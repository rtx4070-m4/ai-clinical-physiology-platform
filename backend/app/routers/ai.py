"""
AI interpretation and risk summary endpoints.
Calls the Anthropic Claude API from the backend.
"""
from fastapi import APIRouter, Depends, HTTPException
from app.schemas import AIInterpretRequest, AIInterpretResponse, RiskSummaryRequest, RiskSummaryResponse
from app.calculators import CALCULATOR_META
from app.ml.risk_model import compute_risk_profile
from app.security import get_current_user
import httpx
import os

router = APIRouter()

ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages"
MODEL = "claude-sonnet-4-20250514"


async def _call_claude(prompt: str, max_tokens: int = 900) -> tuple[str, int]:
    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    if not api_key:
        return "AI interpretation unavailable – ANTHROPIC_API_KEY not configured.", 0

    headers = {
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
    }
    payload = {
        "model": MODEL,
        "max_tokens": max_tokens,
        "messages": [{"role": "user", "content": prompt}],
    }

    async with httpx.AsyncClient(timeout=40) as client:
        try:
            resp = await client.post(ANTHROPIC_API_URL, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()
            text = "".join(c.get("text", "") for c in data.get("content", []))
            tokens = data.get("usage", {}).get("output_tokens", 0)
            return text, tokens
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=502, detail=f"Claude API error: {e.response.status_code}")
        except Exception as e:
            raise HTTPException(status_code=502, detail=f"AI service unavailable: {str(e)}")


@router.post("/interpret", response_model=AIInterpretResponse)
async def ai_interpret(
    req: AIInterpretRequest,
    current_user=Depends(get_current_user),
):
    """Get AI clinical interpretation for a single calculation result."""
    meta = CALCULATOR_META.get(req.calc_type, {})
    calc_label = meta.get("label", req.calc_type)
    category   = meta.get("category", "Clinical")

    fields_info = ""
    if "fields" in meta:
        fields_info = "\n".join(
            f"  - {f['label']}: {req.inputs.get(f['id'], 'N/A')}"
            for f in meta["fields"]
        )

    status_str = "ABNORMAL ⚠️" if req.is_abnormal else "Within normal range ✓"
    patient_ctx = f"\nAdditional patient context: {req.patient_context}" if req.patient_context else ""

    prompt = f"""You are a clinical decision support AI embedded in a hospital physiology platform. 
A clinician has requested interpretation of the following result.

Calculator: {calc_label} ({category})
Input values:
{fields_info}
Result: {req.result_value} {req.result_unit}{f" — {req.result_category}" if req.result_category else ""}
Status: {status_str}{patient_ctx}

Provide a concise, clinically actionable interpretation with exactly these four sections:

**Clinical Significance**
What this result means physiologically and in the clinical context.

**Potential Causes**
{"The most likely causes of this abnormal result." if req.is_abnormal else "Factors that could shift this value from normal."}

**Clinical Actions**
Specific, prioritised clinical steps to consider based on this result.

**Caveats & Limitations**
Important limitations of this calculation or result to keep in mind.

Be direct and practical. This is a tool for trained clinicians, not patients."""

    text, tokens = await _call_claude(prompt)
    return AIInterpretResponse(interpretation=text, model=MODEL, tokens_used=tokens)


@router.post("/risk-summary", response_model=RiskSummaryResponse)
async def risk_summary(
    req: RiskSummaryRequest,
    current_user=Depends(get_current_user),
):
    """Compute risk profile and optionally generate an AI summary."""
    calc_list = [c.model_dump() for c in req.calculations]
    risk = compute_risk_profile(calc_list)

    ai_summary = None
    if req.calculations:
        calc_summary = "\n".join(
            f"- {c.calc_label or c.calc_type}: {c.result_value} {c.result_unit}"
            f"{f' ({c.result_category})' if c.result_category else ''}"
            f" → {'ABNORMAL' if c.is_abnormal else 'Normal'}"
            for c in req.calculations
        )
        patient_ctx = f"\nPatient context: {req.patient_context}" if req.patient_context else ""

        prompt = f"""You are a clinical AI system providing a holistic patient risk summary.

Calculated physiology values:
{calc_summary}

Computed risk scores:
- Cardiovascular: {risk['cv_risk']}%
- Renal: {risk['renal_risk']}%
- Septic/Infectious: {risk['septic_risk']}%
- Respiratory: {risk['respiratory_risk']}%
- Overall ML-estimated deterioration risk: {risk['ml_deterioration_probability']}%{patient_ctx}

Active clinical alerts: {len(risk['alerts'])}
{chr(10).join(f"  • {a['title']}: {a['msg']}" for a in risk['alerts'][:5])}

Provide a 3-paragraph clinical risk summary:
Paragraph 1: Overall clinical picture and most critical concern.
Paragraph 2: Organ systems at risk and the physiological reasoning.
Paragraph 3: Prioritised immediate clinical actions and monitoring requirements.

Be specific, actionable, and direct. This is for a trained clinician."""

        ai_summary, _ = await _call_claude(prompt, max_tokens=800)

    return RiskSummaryResponse(
        cv_risk=risk["cv_risk"],
        renal_risk=risk["renal_risk"],
        septic_risk=risk["septic_risk"],
        respiratory_risk=risk["respiratory_risk"],
        overall_risk=risk["overall_risk"],
        alerts=risk["alerts"],
        ai_summary=ai_summary,
    )
