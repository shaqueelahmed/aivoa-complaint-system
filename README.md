# AIVOA — AI-Powered Customer Complaint Management System

AI-first complaint intake tool for pharmaceutical manufacturing (API/FDF). The complaint
form is **never filled manually** — every field is populated by the AI Copilot via one of
three flows: **Log**, **Edit**, or **Document Extraction**.

## Architecture

```
User (chat prompt / file upload)
        │
        ▼
React + Redux frontend  ──axios──▶  FastAPI backend
        ▲                                │
        │                                ▼
   Redux store  ◀────JSON────  LangGraph workflow
   (single source                 │        │
    of truth for form)      extract/edit  risk
                              node          node
                                │            │
                                ▼            ▼
                              Groq (gemma2-9b-it,
                              fallback llama-3.3-70b-versatile)
                                       │
                                       ▼
                              respond_node → assistant_message
                                       │
                                       ▼
                              Postgres/MySQL (complaints table)
```

### Why LangGraph here
Each user action is modeled as a small graph so the risk assessment is *always* derived
from the freshest field state, no matter which entry point triggered it:

- **Log Complaint**: `extract_node → risk_node → respond_node`
- **Edit Complaint**: `edit_node → risk_node → respond_node` (existing fields are merged,
  not overwritten, unless the instruction changes them)
- **Document Extraction**: same as Log, but the input is parsed document text instead of
  a raw prompt

`route_by_mode` in `agents/graph.py` is the conditional entry point that picks the first node.

### Why the form is `disabled` in React
This directly encodes the assignment's hard constraint ("manual data entry ... is strictly
prohibited"). Every `<input>` in `ComplaintForm.jsx` is disabled and reads straight from
Redux — the only way values change is a fulfilled `logComplaint` / `editComplaint` /
`extractFromDocument` thunk.

## Setup

### 1. Database
Create a database (Postgres or MySQL) named e.g. `aivoa_complaints`. Tables are
auto-created on backend startup via `Base.metadata.create_all`.

### 2. Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in GROQ_API_KEY and DATABASE_URL
uvicorn app.main:app --reload --port 8000
```

Get a free Groq API key at https://console.groq.com — the assignment specifies
`gemma2-9b-it` as primary, with `llama-3.3-70b-versatile` as a fallback/reasoning model
(already wired up in `groq_client.py`, which retries on the fallback if the primary
model's JSON output fails to parse).

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Visit http://localhost:5173. Vite proxies `/api/*` to the backend on port 8000.

## Try it
- **Log**: type `"Apollo Pharmacy reported discolored capsules in Amoxicillin 500mg
  capsules, batch AMX240501, expiry 03/2027"` in the chat box.
- **Edit**: after a complaint is logged, type `"change the batch number to BMX240602"`.
- **Extract**: drop a `.txt` or `.pdf` complaint email/document into the upload zone.

## Sample test documents
Since production-grade OCR isn't required, create a couple of realistic `.txt` "complaint
emails" (e.g. a customer reporting a batch defect with product name, strength, batch
number, and quantity affected) to use for the Document Extraction demo — this satisfies
the assignment's note that you may create your own sample PDFs/emails/images.

## Suggested bonus features to add next
- **Complaint Completeness Checker**: a LangGraph node that flags missing mandatory
  fields before allowing "Save Complaint."
- **Duplicate Complaint Detection**: query existing complaints by product+batch before
  inserting a new row; surface a warning in `assistant_message`.
- **CAPA Recommendation**: extend `risk_node`'s prompt/output to also suggest a
  Corrective and Preventive Action.

## Notes for your demo video
Walk through: chat input → `AICopilot.jsx` dispatch → `complaintSlice.js` thunk → FastAPI
route in `routers/complaints.py` → `complaint_graph.invoke(...)` → Groq call in
`groq_client.py` → JSON merged into DB row → response flows back into Redux → form
re-renders. This end-to-end trace is exactly what the assignment asks you to demonstrate.
