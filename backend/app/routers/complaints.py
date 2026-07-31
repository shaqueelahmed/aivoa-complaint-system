from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pypdf import PdfReader
import io

from app.database import get_db
from app.models import Complaint
from app.schemas import LogComplaintRequest, EditComplaintRequest, SaveComplaintRequest, AgentResponse
from app.agents.graph import complaint_graph, FIELD_KEYS

router = APIRouter(prefix="/api/complaint", tags=["complaint"])


def _complaint_to_dict(c: Complaint) -> dict:
    return {k: getattr(c, k) for k in FIELD_KEYS}


def _persist_result(db: Session, complaint: Complaint, fields: dict, risk: dict) -> Complaint:
    for k, v in fields.items():
        if v is not None:
            setattr(complaint, k, v)
    complaint.severity = risk.get("severity")
    complaint.priority = risk.get("priority")
    complaint.recommended_action = risk.get("recommended_action")
    complaint.risk_reasoning = risk.get("risk_reasoning")
    complaint.status = "Triaged" if risk.get("severity") else complaint.status
    db.commit()
    db.refresh(complaint)
    return complaint


@router.post("/log", response_model=AgentResponse)
def log_complaint(payload: LogComplaintRequest, db: Session = Depends(get_db)):
    result = complaint_graph.invoke({"mode": "log", "user_prompt": payload.prompt})

    complaint = Complaint()
    db.add(complaint)
    db.commit()
    db.refresh(complaint)
    complaint = _persist_result(db, complaint, result["fields"], result["risk"])

    return AgentResponse(
        complaint_id=complaint.id,
        fields=result["fields"],
        risk=result["risk"],
        assistant_message=result["assistant_message"],
    )


@router.post("/edit", response_model=AgentResponse)
def edit_complaint(payload: EditComplaintRequest, db: Session = Depends(get_db)):
    complaint = db.query(Complaint).filter(Complaint.id == payload.complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    result = complaint_graph.invoke({
        "mode": "edit",
        "user_prompt": payload.prompt,
        "existing_fields": _complaint_to_dict(complaint),
    })
    complaint = _persist_result(db, complaint, result["fields"], result["risk"])

    return AgentResponse(
        complaint_id=complaint.id,
        fields=result["fields"],
        risk=result["risk"],
        assistant_message=result["assistant_message"],
    )


@router.post("/extract", response_model=AgentResponse)
async def extract_complaint(file: UploadFile = File(...), db: Session = Depends(get_db)):
    raw = await file.read()
    doc_text = ""

    if file.filename.lower().endswith(".pdf"):
        reader = PdfReader(io.BytesIO(raw))
        doc_text = "\n".join(page.extract_text() or "" for page in reader.pages)
    else:
        # .txt, .eml, or plain email paste all decode fine as text
        doc_text = raw.decode("utf-8", errors="ignore")

    if not doc_text.strip():
        raise HTTPException(status_code=400, detail="Could not read any text from the document")

    result = complaint_graph.invoke({"mode": "extract", "document_text": doc_text})

    complaint = Complaint()
    db.add(complaint)
    db.commit()
    db.refresh(complaint)
    complaint = _persist_result(db, complaint, result["fields"], result["risk"])

    return AgentResponse(
        complaint_id=complaint.id,
        fields=result["fields"],
        risk=result["risk"],
        assistant_message=result["assistant_message"],
    )


@router.get("/{complaint_id}", response_model=AgentResponse)
def get_complaint(complaint_id: int, db: Session = Depends(get_db)):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return AgentResponse(
        complaint_id=complaint.id,
        fields=_complaint_to_dict(complaint),
        risk={
            "severity": complaint.severity,
            "priority": complaint.priority,
            "recommended_action": complaint.recommended_action,
            "risk_reasoning": complaint.risk_reasoning,
        },
        assistant_message="Loaded existing complaint record.",
    )


@router.put("/{complaint_id}", response_model=AgentResponse)
def save_complaint(complaint_id: int, payload: SaveComplaintRequest, db: Session = Depends(get_db)):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    
    # Update fields from the request payload
    for k, v in payload.fields.dict().items():
        if v is not None:
            setattr(complaint, k, v)
    
    # Update risk assessment from the request payload
    complaint.severity = payload.risk.severity
    complaint.priority = payload.risk.priority
    complaint.recommended_action = payload.risk.recommended_action
    complaint.risk_reasoning = payload.risk.risk_reasoning
    
    db.commit()
    db.refresh(complaint)
    
    return AgentResponse(
        complaint_id=complaint.id,
        fields=_complaint_to_dict(complaint),
        risk={
            "severity": complaint.severity,
            "priority": complaint.priority,
            "recommended_action": complaint.recommended_action,
            "risk_reasoning": complaint.risk_reasoning,
        },
        assistant_message="Complaint saved successfully.",
    )
