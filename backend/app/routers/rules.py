"""Rule-Aware AI Assistant (RAG Compliance Chatbot over BOCW Act 1996 & OSHA 1926)."""
from __future__ import annotations
from fastapi import APIRouter
from app.schemas import RuleAskRequest, RuleAskResponse
from app.services.rag_engine import rag_engine

router = APIRouter(prefix="/api/rules", tags=["Compliance RAG"])


@router.post("/ask", response_model=RuleAskResponse)
async def ask_compliance_rules(req: RuleAskRequest):
    result = await rag_engine.ask(req.question, zone=req.zone)
    return RuleAskResponse(**result)
