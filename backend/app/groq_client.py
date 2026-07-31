import json
import re
from groq import Groq
from app.config import GROQ_API_KEY, GROQ_MODEL, GROQ_FALLBACK_MODEL

client = Groq(api_key=GROQ_API_KEY)


def _strip_code_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r"^```(json)?", "", text).strip()
    text = re.sub(r"```$", "", text).strip()
    return text


def call_llm_json(system_prompt: str, user_prompt: str, model: str = None) -> dict:
    """Calls Groq and forces the model to respond with ONLY a JSON object.
    Falls back to llama-3.3-70b-versatile if the primary model errors out
    or returns unparseable JSON.
    """
    chosen_model = model or GROQ_MODEL

    def _run(m: str) -> dict:
        completion = client.chat.completions.create(
            model=m,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.2,
            response_format={"type": "json_object"},
        )
        raw = completion.choices[0].message.content
        return json.loads(_strip_code_fences(raw))

    try:
        return _run(chosen_model)
    except Exception:
        # gemma2-9b-it can occasionally wobble on strict JSON mode;
        # retry once on the bigger llama model before giving up.
        return _run(GROQ_FALLBACK_MODEL)


def call_llm_text(system_prompt: str, user_prompt: str, model: str = None) -> str:
    chosen_model = model or GROQ_MODEL
    completion = client.chat.completions.create(
        model=chosen_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.4,
    )
    return completion.choices[0].message.content
