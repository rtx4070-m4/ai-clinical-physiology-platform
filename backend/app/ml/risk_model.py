"""
Risk stratification engine.
Uses rule-based scoring + a simple scikit-learn logistic regression
trained on synthetic data to demonstrate ML integration.
"""
import numpy as np
from typing import List, Dict, Any, Tuple
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
import warnings
warnings.filterwarnings("ignore")


# ─── Synthetic training data for demo ML model ───────────────────────────────
# Features: [sofa, apache2, map, egfr, lactate_proxy]
# Label: 1 = high risk of deterioration, 0 = low risk

_TRAIN_X = np.array([
    [0, 5,  95, 85, 1.2],
    [1, 8,  82, 72, 1.5],
    [2, 12, 78, 58, 2.1],
    [3, 15, 70, 45, 2.8],
    [4, 18, 65, 35, 3.5],
    [6, 22, 60, 28, 4.2],
    [8, 28, 55, 20, 5.1],
    [10,32, 48, 15, 6.0],
    [1, 6,  90, 80, 1.3],
    [2, 10, 85, 68, 1.8],
    [5, 20, 68, 38, 3.8],
    [7, 25, 58, 22, 5.5],
    [0, 4,  98, 90, 1.0],
    [3, 16, 72, 42, 3.0],
    [9, 30, 52, 18, 5.8],
    [12,38, 45, 12, 7.2],
])

_TRAIN_Y = np.array([0, 0, 0, 1, 1, 1, 1, 1,
                     0, 0, 1, 1, 0, 1, 1, 1])

_scaler = StandardScaler()
_X_scaled = _scaler.fit_transform(_TRAIN_X)
_ml_model = LogisticRegression(random_state=42, max_iter=1000)
_ml_model.fit(_X_scaled, _TRAIN_Y)


def ml_risk_probability(
    sofa: float = 0,
    apache2: float = 0,
    map_val: float = 90,
    egfr: float = 90,
    lactate_proxy: float = 1.0,
) -> float:
    """Return probability [0, 1] of high-risk deterioration."""
    x = np.array([[sofa, apache2, map_val, egfr, lactate_proxy]])
    x_scaled = _scaler.transform(x)
    prob = _ml_model.predict_proba(x_scaled)[0][1]
    return round(float(prob), 3)


# ─── Rule-based composite scorer ─────────────────────────────────────────────

def compute_risk_profile(
    results: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Given a list of {calc_type, result_value, result_unit, is_abnormal, result_category},
    return composite risk scores and clinical alerts.
    """
    cv_risk    = 0
    renal_risk = 0
    septic_risk = 0
    resp_risk   = 0
    alerts: List[Dict[str, str]] = []

    sofa_val    = 0.0
    apache_val  = 0.0
    map_val     = 90.0
    egfr_val    = 90.0

    for r in results:
        ct  = r.get("calc_type", "")
        val = float(r.get("result_value", 0))
        abn = r.get("is_abnormal", False)
        cat = r.get("result_category", "")

        if ct == "map":
            map_val = val
            if val < 65:
                cv_risk += 40
                alerts.append({"type": "danger", "title": f"Critical MAP: {val:.1f} mmHg",
                                "msg": "MAP <65 mmHg – high risk of end-organ hypoperfusion."})
            elif val < 70:
                cv_risk += 20
                alerts.append({"type": "warning", "title": f"Low MAP: {val:.1f} mmHg",
                                "msg": "Consider vasopressors or fluid resuscitation."})

        elif ct == "egfr":
            egfr_val = val
            if val < 15:
                renal_risk += 80
                alerts.append({"type": "danger", "title": f"Kidney Failure – eGFR {val:.1f}",
                                "msg": f"{cat}. Renal replacement therapy may be required."})
            elif val < 30:
                renal_risk += 55
                alerts.append({"type": "danger", "title": f"Severely Reduced eGFR: {val:.1f}",
                                "msg": f"{cat}. Adjust drug dosing. Nephrology consult."})
            elif val < 60:
                renal_risk += 30
                alerts.append({"type": "warning", "title": f"Reduced eGFR: {val:.1f}",
                                "msg": f"{cat}. Monitor electrolytes and creatinine."})

        elif ct == "sofa":
            sofa_val = val
            if val >= 6:
                septic_risk += 70
                alerts.append({"type": "danger", "title": f"High SOFA Score: {val:.0f}",
                                "msg": f"{cat}. Sepsis / organ failure – aggressive management required."})
            elif val >= 2:
                septic_risk += 35
                alerts.append({"type": "warning", "title": f"Elevated SOFA Score: {val:.0f}",
                                "msg": "Organ dysfunction present. Monitor closely."})

        elif ct == "apache2":
            apache_val = val
            if val > 30:
                septic_risk += 40
                alerts.append({"type": "danger", "title": f"High APACHE II: {val:.0f}",
                                "msg": f"{cat}. Consider ICU-level care."})
            elif val > 20:
                septic_risk += 20
                alerts.append({"type": "warning", "title": f"Elevated APACHE II: {val:.0f}",
                                "msg": "Significant illness severity."})

        elif ct == "gcs":
            if val <= 8:
                alerts.append({"type": "danger", "title": f"GCS {val:.0f} – Severe Impairment",
                                "msg": "Consider airway protection. Urgent neurology review."})
                cv_risk += 15
            elif val <= 12:
                alerts.append({"type": "warning", "title": f"GCS {val:.0f} – Moderate Impairment",
                                "msg": "Close neurological monitoring required."})

        elif ct == "anion_gap" and abn:
            alerts.append({"type": "warning", "title": f"Elevated Anion Gap: {val:.1f} mEq/L",
                            "msg": "Consider MUDPILES: Methanol, Uremia, DKA, Propylene glycol, INH, Lactic acidosis, Ethylene glycol, Salicylates."})

        elif ct == "aa_gradient" and abn:
            resp_risk += 35
            alerts.append({"type": "warning", "title": f"Elevated A-a Gradient: {val:.1f} mmHg",
                            "msg": "V/Q mismatch, intrapulmonary shunt, or diffusion impairment."})

        elif ct == "do2" and abn:
            if val < 400:
                resp_risk += 50
                alerts.append({"type": "danger", "title": f"Critical O₂ Delivery: {val:.0f} mL/min",
                                "msg": "Tissue hypoxia likely. Optimise Hb, CO, and SaO₂."})
            else:
                resp_risk += 25
                alerts.append({"type": "warning", "title": f"Reduced O₂ Delivery: {val:.0f} mL/min",
                                "msg": "Monitor for signs of tissue hypoxia."})

        elif ct == "chadsvasc" and val >= 2:
            cv_risk += 20
            alerts.append({"type": "warning", "title": f"CHA₂DS₂-VASc Score: {val:.0f}",
                            "msg": "High stroke risk – anticoagulation strongly recommended."})

        elif ct == "bmi" and abn:
            cv_risk += 10 if val > 30 else 5

        elif ct == "fena" and abn:
            renal_risk += 15
            alerts.append({"type": "warning", "title": f"Elevated FENa: {val:.2f}%",
                            "msg": "Suggests intrinsic renal AKI (ATN). Review nephrotoxins."})

        elif ct == "meld" and val >= 15:
            alerts.append({"type": "danger" if val >= 25 else "warning",
                            "title": f"MELD-Na Score: {val:.1f}",
                            "msg": r.get("result_category", "")})

        elif ct == "wells_dvt" and val > 2:
            alerts.append({"type": "warning", "title": f"High Wells DVT Score: {val:.0f}",
                            "msg": "High pre-test probability of DVT. Order compression ultrasound."})

    # Cap at 100
    cv_risk    = min(cv_risk,    100)
    renal_risk = min(renal_risk, 100)
    septic_risk = min(septic_risk, 100)
    resp_risk   = min(resp_risk,  100)
    overall     = min(int((cv_risk + renal_risk + septic_risk + resp_risk) / 4), 100)

    # ML enhancement
    lactate_proxy = 1.0 + (septic_risk / 100) * 6  # proxy from septic score
    ml_prob = ml_risk_probability(sofa_val, apache_val, map_val, egfr_val, lactate_proxy)
    ml_pct  = int(ml_prob * 100)
    overall = min(int((overall + ml_pct) / 2), 100)

    return {
        "cv_risk":         cv_risk,
        "renal_risk":      renal_risk,
        "septic_risk":     septic_risk,
        "respiratory_risk": resp_risk,
        "overall_risk":    overall,
        "ml_deterioration_probability": ml_pct,
        "alerts":          alerts,
    }
