from typing import TypedDict, Optional, Literal
from langgraph.graph import StateGraph, END

from app.groq_client import call_llm_json, call_llm_text
from app.agents.prompts import (
    EXTRACTION_SYSTEM_PROMPT,
    EDIT_SYSTEM_PROMPT,
    RISK_SYSTEM_PROMPT,
    CHAT_REPLY_SYSTEM_PROMPT,
    DOCUMENT_EXTRACTION_PREFIX,
)

FIELD_KEYS = [
    "complaint_source", "customer_name", "product_name", "product_strength",
    "batch_number", "manufacturing_date", "expiry_date", "quantity_affected",
    "complaint_type", "complaint_date", "description",
]


class ComplaintState(TypedDict, total=False):
    mode: Literal["log", "edit", "extract"]
    user_prompt: str
    document_text: Optional[str]
    existing_fields: Optional[dict]
    fields: dict
    risk: dict
    assistant_message: str


# ---------- Nodes ----------

def extract_node(state: ComplaintState) -> ComplaintState:
    """Handles both fresh 'log' prompts and 'extract from document' cases."""
    if state["mode"] == "extract":
        user_content = DOCUMENT_EXTRACTION_PREFIX.format(doc_text=state["document_text"])
    else:
        user_content = state["user_prompt"]

    fields = call_llm_json(EXTRACTION_SYSTEM_PROMPT, user_content)
    # normalize missing keys
    clean = {k: fields.get(k) for k in FIELD_KEYS}
    state["fields"] = clean
    return state


def edit_node(state: ComplaintState) -> ComplaintState:
    payload = (
        f"Current record:\n{state['existing_fields']}\n\n"
        f"Instruction: {state['user_prompt']}"
    )
    fields = call_llm_json(EDIT_SYSTEM_PROMPT, payload)
    clean = {k: fields.get(k, state["existing_fields"].get(k)) for k in FIELD_KEYS}
    state["fields"] = clean
    return state


def risk_node(state: ComplaintState) -> ComplaintState:
    risk = call_llm_json(RISK_SYSTEM_PROMPT, str(state["fields"]))
    state["risk"] = {
        "severity": risk.get("severity"),
        "priority": risk.get("priority"),
        "recommended_action": risk.get("recommended_action"),
        "risk_reasoning": risk.get("risk_reasoning"),
    }
    return state


def respond_node(state: ComplaintState) -> ComplaintState:
    summary_input = f"Fields filled: {state['fields']}\nRisk assessment: {state['risk']}"
    message = call_llm_text(CHAT_REPLY_SYSTEM_PROMPT, summary_input)
    state["assistant_message"] = message.strip()
    return state


def route_by_mode(state: ComplaintState) -> str:
    return "edit_node" if state["mode"] == "edit" else "extract_node"


# ---------- Graph assembly ----------

def build_graph():
    graph = StateGraph(ComplaintState)
    graph.add_node("extract_node", extract_node)
    graph.add_node("edit_node", edit_node)
    graph.add_node("risk_node", risk_node)
    graph.add_node("respond_node", respond_node)

    graph.set_conditional_entry_point(
        route_by_mode, {"extract_node": "extract_node", "edit_node": "edit_node"}
    )
    graph.add_edge("extract_node", "risk_node")
    graph.add_edge("edit_node", "risk_node")
    graph.add_edge("risk_node", "respond_node")
    graph.add_edge("respond_node", END)

    return graph.compile()


complaint_graph = build_graph()
