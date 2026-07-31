from pydantic import BaseModel
from typing import Optional


class ComplaintFields(BaseModel):
    """Mirrors the left-hand form. Every field is optional because the
    AI only fills in what it could confidently extract."""
    complaint_source: Optional[str] = None
    customer_name: Optional[str] = None
    product_name: Optional[str] = None
    product_strength: Optional[str] = None
    batch_number: Optional[str] = None
    manufacturing_date: Optional[str] = None
    expiry_date: Optional[str] = None
    quantity_affected: Optional[str] = None
    complaint_type: Optional[str] = None
    complaint_date: Optional[str] = None
    description: Optional[str] = None


class RiskAssessment(BaseModel):
    severity: Optional[str] = None
    priority: Optional[str] = None
    recommended_action: Optional[str] = None
    risk_reasoning: Optional[str] = None


class AgentResponse(BaseModel):
    """What every LangGraph run returns to the frontend."""
    complaint_id: int
    fields: ComplaintFields
    risk: RiskAssessment
    assistant_message: str


class LogComplaintRequest(BaseModel):
    prompt: str


class EditComplaintRequest(BaseModel):
    complaint_id: int
    prompt: str


class SaveComplaintRequest(BaseModel):
    fields: ComplaintFields
    risk: RiskAssessment
