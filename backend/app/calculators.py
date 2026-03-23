"""
All physiology calculators.
Each function receives a dict of float inputs and returns a dict:
  { value, unit, category (optional), isAbnormal, hint (optional) }
"""
import math
from typing import Any, Dict


# ─── Registry of calculator metadata ─────────────────────────────────────────

CALCULATOR_META: Dict[str, Dict[str, Any]] = {
    "bmi": {
        "label": "Body Mass Index (BMI)",
        "category": "Anthropometry",
        "icon": "⚖️",
        "fields": [
            {"id": "weight", "label": "Weight (kg)", "min": 1,   "max": 500, "step": 0.1},
            {"id": "height", "label": "Height (cm)", "min": 50,  "max": 250, "step": 0.1},
        ],
    },
    "bsa": {
        "label": "Body Surface Area (BSA)",
        "category": "Anthropometry",
        "icon": "📐",
        "fields": [
            {"id": "weight", "label": "Weight (kg)", "min": 1,   "max": 500, "step": 0.1},
            {"id": "height", "label": "Height (cm)", "min": 50,  "max": 250, "step": 0.1},
        ],
    },
    "ibw": {
        "label": "Ideal Body Weight (IBW)",
        "category": "Anthropometry",
        "icon": "🏋️",
        "fields": [
            {"id": "height", "label": "Height (cm)", "min": 100, "max": 250, "step": 0.1},
            {"id": "sex",    "label": "Sex (1=Male, 0=Female)", "min": 0, "max": 1, "step": 1},
        ],
    },
    "map": {
        "label": "Mean Arterial Pressure (MAP)",
        "category": "Cardiovascular",
        "icon": "❤️",
        "fields": [
            {"id": "sbp", "label": "Systolic BP (mmHg)",  "min": 60,  "max": 300, "step": 1},
            {"id": "dbp", "label": "Diastolic BP (mmHg)", "min": 30,  "max": 200, "step": 1},
        ],
    },
    "pp": {
        "label": "Pulse Pressure",
        "category": "Cardiovascular",
        "icon": "💓",
        "fields": [
            {"id": "sbp", "label": "Systolic BP (mmHg)",  "min": 60,  "max": 300, "step": 1},
            {"id": "dbp", "label": "Diastolic BP (mmHg)", "min": 30,  "max": 200, "step": 1},
        ],
    },
    "co_fick": {
        "label": "Cardiac Output – Fick Method",
        "category": "Cardiovascular",
        "icon": "🫀",
        "fields": [
            {"id": "vo2",  "label": "O₂ Consumption (mL/min)",    "min": 50,  "max": 1000, "step": 1},
            {"id": "cao2", "label": "Arterial O₂ Content (mL/dL)", "min": 5,   "max": 25,   "step": 0.1},
            {"id": "cvo2", "label": "Venous O₂ Content (mL/dL)",   "min": 1,   "max": 20,   "step": 0.1},
        ],
    },
    "cardiac_index": {
        "label": "Cardiac Index (CI)",
        "category": "Cardiovascular",
        "icon": "📊",
        "fields": [
            {"id": "co",  "label": "Cardiac Output (L/min)", "min": 1,   "max": 15,  "step": 0.1},
            {"id": "bsa", "label": "BSA (m²)",               "min": 0.5, "max": 3,   "step": 0.01},
        ],
    },
    "svr": {
        "label": "Systemic Vascular Resistance (SVR)",
        "category": "Cardiovascular",
        "icon": "🔴",
        "fields": [
            {"id": "map", "label": "MAP (mmHg)",              "min": 40, "max": 150, "step": 1},
            {"id": "cvp", "label": "CVP (mmHg)",              "min": 0,  "max": 25,  "step": 1},
            {"id": "co",  "label": "Cardiac Output (L/min)",  "min": 1,  "max": 15,  "step": 0.1},
        ],
    },
    "egfr": {
        "label": "eGFR – CKD-EPI",
        "category": "Renal",
        "icon": "🫘",
        "fields": [
            {"id": "creatinine", "label": "Serum Creatinine (mg/dL)", "min": 0.1, "max": 20,  "step": 0.01},
            {"id": "age",        "label": "Age (years)",               "min": 18,  "max": 120, "step": 1},
            {"id": "sex",        "label": "Sex (1=Female, 0=Male)",    "min": 0,   "max": 1,   "step": 1},
        ],
    },
    "fena": {
        "label": "Fractional Excretion of Sodium (FENa)",
        "category": "Renal",
        "icon": "🧪",
        "fields": [
            {"id": "uNa", "label": "Urine Na (mEq/L)",           "min": 1,   "max": 200,  "step": 1},
            {"id": "pNa", "label": "Plasma Na (mEq/L)",           "min": 100, "max": 170,  "step": 1},
            {"id": "uCr", "label": "Urine Creatinine (mg/dL)",    "min": 1,   "max": 500,  "step": 1},
            {"id": "pCr", "label": "Plasma Creatinine (mg/dL)",   "min": 0.1, "max": 20,   "step": 0.01},
        ],
    },
    "anion_gap": {
        "label": "Anion Gap",
        "category": "Acid-Base",
        "icon": "⚗️",
        "fields": [
            {"id": "na",   "label": "Sodium (mEq/L)",      "min": 100, "max": 200, "step": 1},
            {"id": "cl",   "label": "Chloride (mEq/L)",    "min": 50,  "max": 150, "step": 1},
            {"id": "hco3", "label": "Bicarbonate (mEq/L)", "min": 5,   "max": 50,  "step": 1},
        ],
    },
    "corrected_na": {
        "label": "Corrected Sodium (Hyperglycemia)",
        "category": "Electrolytes",
        "icon": "🧂",
        "fields": [
            {"id": "na",      "label": "Measured Na (mEq/L)", "min": 100, "max": 180, "step": 1},
            {"id": "glucose", "label": "Glucose (mg/dL)",     "min": 70,  "max": 2000,"step": 1},
        ],
    },
    "osmolality": {
        "label": "Serum Osmolality",
        "category": "Electrolytes",
        "icon": "🔬",
        "fields": [
            {"id": "na",      "label": "Sodium (mEq/L)",  "min": 100, "max": 180, "step": 1},
            {"id": "glucose", "label": "Glucose (mg/dL)", "min": 70,  "max": 2000,"step": 1},
            {"id": "bun",     "label": "BUN (mg/dL)",     "min": 1,   "max": 200, "step": 1},
        ],
    },
    "chadsvasc": {
        "label": "CHA₂DS₂-VASc Score",
        "category": "Cardiovascular Risk",
        "icon": "🫁",
        "fields": [
            {"id": "chf",    "label": "Heart Failure (0/1)",        "min": 0, "max": 1, "step": 1},
            {"id": "htn",    "label": "Hypertension (0/1)",          "min": 0, "max": 1, "step": 1},
            {"id": "age75",  "label": "Age ≥75 years (0/2)",         "min": 0, "max": 2, "step": 1},
            {"id": "dm",     "label": "Diabetes (0/1)",              "min": 0, "max": 1, "step": 1},
            {"id": "stroke", "label": "Prior Stroke/TIA (0/2)",      "min": 0, "max": 2, "step": 1},
            {"id": "vasc",   "label": "Vascular Disease (0/1)",      "min": 0, "max": 1, "step": 1},
            {"id": "age65",  "label": "Age 65–74 years (0/1)",       "min": 0, "max": 1, "step": 1},
            {"id": "female", "label": "Female Sex (0/1)",             "min": 0, "max": 1, "step": 1},
        ],
    },
    "wells_dvt": {
        "label": "Wells DVT Score",
        "category": "Thrombosis",
        "icon": "🦵",
        "fields": [
            {"id": "cancer",      "label": "Active Cancer (0/1)",          "min": 0,  "max": 1, "step": 1},
            {"id": "paralysis",   "label": "Paralysis/Paresis (0/1)",       "min": 0,  "max": 1, "step": 1},
            {"id": "bedridden",   "label": "Bedridden >3 days (0/1)",       "min": 0,  "max": 1, "step": 1},
            {"id": "tenderness",  "label": "Deep Vein Tenderness (0/1)",    "min": 0,  "max": 1, "step": 1},
            {"id": "swelling",    "label": "Entire Leg Swollen (0/1)",      "min": 0,  "max": 1, "step": 1},
            {"id": "calves",      "label": "Calf Swelling >3cm (0/1)",      "min": 0,  "max": 1, "step": 1},
            {"id": "pitting",     "label": "Pitting Edema (0/1)",           "min": 0,  "max": 1, "step": 1},
            {"id": "collateral",  "label": "Collateral Veins (0/1)",        "min": 0,  "max": 1, "step": 1},
            {"id": "alt_dx",      "label": "Alt Dx as likely (-2 or 0)",    "min": -2, "max": 0, "step": 2},
        ],
    },
    "aa_gradient": {
        "label": "Alveolar-Arterial (A-a) Gradient",
        "category": "Respiratory",
        "icon": "🫁",
        "fields": [
            {"id": "fio2",  "label": "FiO₂ (0.21 – 1.0)",         "min": 0.21, "max": 1.0, "step": 0.01},
            {"id": "pco2",  "label": "PaCO₂ (mmHg)",              "min": 10,   "max": 100, "step": 1},
            {"id": "pao2",  "label": "PaO₂ (mmHg)",               "min": 30,   "max": 600, "step": 1},
            {"id": "patm",  "label": "Atmospheric Pressure (mmHg)","min": 500,  "max": 800, "step": 1},
        ],
    },
    "tidal_vol": {
        "label": "Ideal Tidal Volume (ARDSnet)",
        "category": "Respiratory",
        "icon": "💨",
        "fields": [
            {"id": "height", "label": "Height (cm)",               "min": 100, "max": 250, "step": 1},
            {"id": "sex",    "label": "Sex (1=Male, 0=Female)",    "min": 0,   "max": 1,   "step": 1},
        ],
    },
    "do2": {
        "label": "Oxygen Delivery (DO₂)",
        "category": "Respiratory",
        "icon": "🫧",
        "fields": [
            {"id": "co",   "label": "Cardiac Output (L/min)", "min": 1,   "max": 15,  "step": 0.1},
            {"id": "hgb",  "label": "Hemoglobin (g/dL)",      "min": 1,   "max": 25,  "step": 0.1},
            {"id": "sao2", "label": "SaO₂ (%)",               "min": 50,  "max": 100, "step": 0.1},
            {"id": "pao2", "label": "PaO₂ (mmHg)",            "min": 30,  "max": 600, "step": 1},
        ],
    },
    "sofa": {
        "label": "SOFA Score",
        "category": "Critical Care",
        "icon": "🏥",
        "fields": [
            {"id": "pf",         "label": "Respiratory – PaO₂/FiO₂ score (0–4)", "min": 0, "max": 4, "step": 1},
            {"id": "platelets",  "label": "Coagulation – Platelets score (0–4)",  "min": 0, "max": 4, "step": 1},
            {"id": "bilirubin",  "label": "Liver – Bilirubin score (0–4)",        "min": 0, "max": 4, "step": 1},
            {"id": "cv",         "label": "Cardiovascular score (0–4)",           "min": 0, "max": 4, "step": 1},
            {"id": "gcs_s",      "label": "CNS – GCS score (0–4)",                "min": 0, "max": 4, "step": 1},
            {"id": "creatinine", "label": "Renal – Creatinine score (0–4)",       "min": 0, "max": 4, "step": 1},
        ],
    },
    "apache2": {
        "label": "APACHE II Score (simplified)",
        "category": "Critical Care",
        "icon": "⚠️",
        "fields": [
            {"id": "age_pts", "label": "Age Points (0–6)",              "min": 0, "max": 6,  "step": 1},
            {"id": "aps",     "label": "Acute Physiology Score (0–60)", "min": 0, "max": 60, "step": 1},
            {"id": "chr_pts", "label": "Chronic Health Points (0–5)",   "min": 0, "max": 5,  "step": 1},
        ],
    },
    "gcs": {
        "label": "Glasgow Coma Scale (GCS)",
        "category": "Neurology",
        "icon": "🧠",
        "fields": [
            {"id": "eye",    "label": "Eye Opening (1–4)",     "min": 1, "max": 4, "step": 1},
            {"id": "verbal", "label": "Verbal Response (1–5)", "min": 1, "max": 5, "step": 1},
            {"id": "motor",  "label": "Motor Response (1–6)",  "min": 1, "max": 6, "step": 1},
        ],
    },
    "meld": {
        "label": "MELD Score",
        "category": "Hepatology",
        "icon": "🟡",
        "fields": [
            {"id": "bilirubin",  "label": "Bilirubin (mg/dL)",    "min": 0.1, "max": 50,  "step": 0.1},
            {"id": "inr",        "label": "INR",                  "min": 0.5, "max": 15,  "step": 0.01},
            {"id": "creatinine", "label": "Creatinine (mg/dL)",   "min": 0.1, "max": 20,  "step": 0.01},
            {"id": "sodium",     "label": "Sodium (mEq/L)",       "min": 100, "max": 160, "step": 1},
        ],
    },
}


# ─── Calculator functions ─────────────────────────────────────────────────────

def _f(inputs: dict, key: str) -> float:
    """Safe float conversion."""
    return float(inputs.get(key, 0))


def calc_bmi(inputs: dict) -> dict:
    weight, height = _f(inputs, "weight"), _f(inputs, "height")
    h = height / 100
    bmi = weight / (h * h)
    if bmi < 18.5:       cat = "Underweight"
    elif bmi < 25:       cat = "Normal weight"
    elif bmi < 30:       cat = "Overweight"
    elif bmi < 35:       cat = "Obese Class I"
    elif bmi < 40:       cat = "Obese Class II"
    else:                cat = "Obese Class III"
    return {"value": round(bmi, 1), "unit": "kg/m²", "category": cat, "isAbnormal": bmi < 18.5 or bmi >= 25}


def calc_bsa(inputs: dict) -> dict:
    weight, height = _f(inputs, "weight"), _f(inputs, "height")
    bsa = math.sqrt((height * weight) / 3600)   # Mosteller formula
    return {"value": round(bsa, 2), "unit": "m²", "isAbnormal": bsa < 1.5 or bsa > 2.2}


def calc_ibw(inputs: dict) -> dict:
    height, sex = _f(inputs, "height"), _f(inputs, "sex")
    h_in = height / 2.54
    base = 50.0 if sex == 1 else 45.5
    ibw = base + 2.3 * (h_in - 60)
    ibw = max(ibw, 0)
    return {"value": round(ibw, 1), "unit": "kg", "isAbnormal": False,
            "category": f"Adjusted BW (×1.25): {round(ibw * 1.25, 1)} kg"}


def calc_map(inputs: dict) -> dict:
    sbp, dbp = _f(inputs, "sbp"), _f(inputs, "dbp")
    map_val = dbp + (sbp - dbp) / 3
    return {"value": round(map_val, 1), "unit": "mmHg",
            "isAbnormal": map_val < 65 or map_val > 110,
            "category": "Adequate perfusion" if 65 <= map_val <= 110 else "Abnormal perfusion pressure"}


def calc_pp(inputs: dict) -> dict:
    sbp, dbp = _f(inputs, "sbp"), _f(inputs, "dbp")
    pp = sbp - dbp
    return {"value": round(pp, 0), "unit": "mmHg", "isAbnormal": pp < 25 or pp > 60,
            "category": "Narrow PP" if pp < 25 else "Wide PP" if pp > 60 else "Normal PP"}


def calc_co_fick(inputs: dict) -> dict:
    vo2, cao2, cvo2 = _f(inputs, "vo2"), _f(inputs, "cao2"), _f(inputs, "cvo2")
    co = vo2 / ((cao2 - cvo2) * 10)
    return {"value": round(co, 2), "unit": "L/min", "isAbnormal": co < 4 or co > 8}


def calc_cardiac_index(inputs: dict) -> dict:
    co, bsa = _f(inputs, "co"), _f(inputs, "bsa")
    ci = co / bsa if bsa else 0
    return {"value": round(ci, 2), "unit": "L/min/m²",
            "isAbnormal": ci < 2.2 or ci > 4.0,
            "category": "Low CI – cardiogenic shock risk" if ci < 2.2 else "Normal CI" if ci <= 4 else "Elevated CI"}


def calc_svr(inputs: dict) -> dict:
    map_v, cvp, co = _f(inputs, "map"), _f(inputs, "cvp"), _f(inputs, "co")
    svr = ((map_v - cvp) * 80) / co if co else 0
    return {"value": round(svr, 0), "unit": "dyn·s/cm⁵",
            "isAbnormal": svr < 800 or svr > 1200,
            "category": "Low SVR – vasodilatory shock" if svr < 800 else "High SVR – increased afterload" if svr > 1200 else "Normal SVR"}


def calc_egfr(inputs: dict) -> dict:
    cr, age, sex = _f(inputs, "creatinine"), _f(inputs, "age"), _f(inputs, "sex")
    kappa = 0.7 if sex == 1 else 0.9
    alpha = -0.241 if sex == 1 else -0.302
    ratio = cr / kappa
    egfr = 142 * (min(ratio, 1) ** alpha) * (max(ratio, 1) ** -1.200) * (0.9938 ** age)
    if sex == 1:
        egfr *= 1.012
    if egfr >= 90:   stage = "G1 – Normal or high"
    elif egfr >= 60: stage = "G2 – Mildly decreased"
    elif egfr >= 45: stage = "G3a – Mildly-moderately decreased"
    elif egfr >= 30: stage = "G3b – Moderately-severely decreased"
    elif egfr >= 15: stage = "G4 – Severely decreased"
    else:            stage = "G5 – Kidney failure"
    return {"value": round(egfr, 1), "unit": "mL/min/1.73 m²",
            "category": stage, "isAbnormal": egfr < 60}


def calc_fena(inputs: dict) -> dict:
    uNa, pNa = _f(inputs, "uNa"), _f(inputs, "pNa")
    uCr, pCr = _f(inputs, "uCr"), _f(inputs, "pCr")
    fena = (uNa / pNa) / (uCr / pCr) * 100 if (pNa and uCr and pCr) else 0
    cat = "Pre-renal AKI" if fena < 1 else "Intrinsic renal AKI" if fena > 2 else "Indeterminate"
    return {"value": round(fena, 2), "unit": "%", "category": cat, "isAbnormal": fena > 2}


def calc_anion_gap(inputs: dict) -> dict:
    na, cl, hco3 = _f(inputs, "na"), _f(inputs, "cl"), _f(inputs, "hco3")
    ag = na - cl - hco3
    cat = "Elevated AG – MUDPILES?" if ag > 12 else "Low AG – Hypoalbuminemia?" if ag < 3 else "Normal"
    return {"value": round(ag, 1), "unit": "mEq/L",
            "category": cat, "isAbnormal": ag > 12 or ag < 3}


def calc_corrected_na(inputs: dict) -> dict:
    na, glucose = _f(inputs, "na"), _f(inputs, "glucose")
    corr_na = na + 0.016 * (glucose - 100)
    return {"value": round(corr_na, 1), "unit": "mEq/L",
            "isAbnormal": corr_na < 135 or corr_na > 145,
            "category": "Hyponatremia" if corr_na < 135 else "Hypernatremia" if corr_na > 145 else "Normal"}


def calc_osmolality(inputs: dict) -> dict:
    na, glucose, bun = _f(inputs, "na"), _f(inputs, "glucose"), _f(inputs, "bun")
    osm = 2 * na + glucose / 18 + bun / 2.8
    return {"value": round(osm, 1), "unit": "mOsm/kg",
            "isAbnormal": osm < 275 or osm > 295,
            "category": "Hypoosmolality" if osm < 275 else "Hyperosmolality" if osm > 295 else "Normal"}


def calc_chadsvasc(inputs: dict) -> dict:
    score = sum(int(_f(inputs, k)) for k in
                ["chf", "htn", "age75", "dm", "stroke", "vasc", "age65", "female"])
    risk = "Low – anticoagulation generally not indicated" if score == 0 \
        else "Moderate – consider anticoagulation" if score == 1 \
        else "High – anticoagulation recommended"
    annual_stroke = ["0%", "1.3%", "2.2%", "3.2%", "4.0%", "6.7%", "9.8%", "9.6%", "12.5%", "15.2%"]
    pct = annual_stroke[min(score, 8)]
    return {"value": score, "unit": "points",
            "category": f"{risk} | Approx annual stroke risk: {pct}",
            "isAbnormal": score >= 2}


def calc_wells_dvt(inputs: dict) -> dict:
    score = sum(_f(inputs, k) for k in
                ["cancer", "paralysis", "bedridden", "tenderness",
                 "swelling", "calves", "pitting", "collateral", "alt_dx"])
    prob = "Low probability (<5%)" if score <= 0 \
        else "Moderate probability (~17%)" if score <= 2 \
        else "High probability (~53%)"
    return {"value": score, "unit": "points", "category": prob, "isAbnormal": score > 0}


def calc_aa_gradient(inputs: dict) -> dict:
    fio2  = _f(inputs, "fio2")
    pco2  = _f(inputs, "pco2")
    pao2  = _f(inputs, "pao2")
    patm  = _f(inputs, "patm") or 760
    pao2_alv = fio2 * (patm - 47) - pco2 / 0.8
    aag = pao2_alv - pao2
    normal_upper = 2.5 + 0.21 * 25   # age-adjusted rough estimate
    cat = "Normal" if aag <= normal_upper else "Elevated – V/Q mismatch, shunt, or diffusion defect"
    return {"value": round(aag, 1), "unit": "mmHg", "category": cat, "isAbnormal": aag > normal_upper}


def calc_tidal_vol(inputs: dict) -> dict:
    height, sex = _f(inputs, "height"), _f(inputs, "sex")
    h_in = height / 2.54
    ibw = (50.0 if sex == 1 else 45.5) + 2.3 * (h_in - 60)
    ibw = max(ibw, 0)
    tv6 = round(ibw * 6)
    tv8 = round(ibw * 8)
    return {"value": tv6, "unit": "mL",
            "category": f"6 mL/kg IBW: {tv6} mL | 8 mL/kg IBW: {tv8} mL | IBW: {round(ibw, 1)} kg",
            "isAbnormal": False}


def calc_do2(inputs: dict) -> dict:
    co   = _f(inputs, "co")
    hgb  = _f(inputs, "hgb")
    sao2 = _f(inputs, "sao2")
    pao2 = _f(inputs, "pao2")
    cao2 = (hgb * 1.34 * (sao2 / 100)) + (0.0031 * pao2)
    do2  = co * cao2 * 10
    return {"value": round(do2, 0), "unit": "mL/min",
            "isAbnormal": do2 < 520 or do2 > 720,
            "category": "Inadequate DO₂ – tissue hypoxia risk" if do2 < 520 else "Normal DO₂" if do2 <= 720 else "Elevated DO₂"}


def calc_sofa(inputs: dict) -> dict:
    score = sum(int(_f(inputs, k)) for k in ["pf", "platelets", "bilirubin", "cv", "gcs_s", "creatinine"])
    if score < 1:     mortality = "<10%"
    elif score <= 6:  mortality = "10–20%"
    elif score <= 9:  mortality = "15–20%"
    elif score <= 11: mortality = "40–50%"
    elif score <= 14: mortality = "50–60%"
    else:             mortality = ">80%"
    return {"value": score, "unit": "points",
            "category": f"Estimated ICU mortality: {mortality}",
            "isAbnormal": score >= 2}


def calc_apache2(inputs: dict) -> dict:
    age_pts = _f(inputs, "age_pts")
    aps     = _f(inputs, "aps")
    chr_pts = _f(inputs, "chr_pts")
    score   = age_pts + aps + chr_pts
    if score < 10:    mortality = "~4%"
    elif score < 20:  mortality = "~15%"
    elif score < 30:  mortality = "~30%"
    elif score < 35:  mortality = "~65%"
    else:             mortality = ">80%"
    return {"value": round(score, 0), "unit": "points",
            "category": f"Predicted hospital mortality: {mortality}",
            "isAbnormal": score > 20}


def calc_gcs(inputs: dict) -> dict:
    eye, verbal, motor = int(_f(inputs, "eye")), int(_f(inputs, "verbal")), int(_f(inputs, "motor"))
    score = eye + verbal + motor
    severity = "Severe TBI / Coma" if score <= 8 \
        else "Moderate TBI" if score <= 12 \
        else "Mild TBI" if score <= 14 \
        else "Normal (15)"
    return {"value": score, "unit": "points", "category": severity, "isAbnormal": score < 15}


def calc_meld(inputs: dict) -> dict:
    bili  = max(_f(inputs, "bilirubin"), 1.0)
    inr   = max(_f(inputs, "inr"), 1.0)
    cr    = min(max(_f(inputs, "creatinine"), 1.0), 4.0)
    na    = min(max(_f(inputs, "sodium"), 125), 137)
    meld  = 3.78 * math.log(bili) + 11.2 * math.log(inr) + 9.57 * math.log(cr) + 6.43
    meld_na = meld + 1.32 * (137 - na) - (0.033 * meld * (137 - na))
    return {"value": round(meld_na, 1), "unit": "points",
            "isAbnormal": meld_na >= 15,
            "category": "Low priority" if meld_na < 15 else "Transplant candidate" if meld_na < 25 else "High priority – urgent transplant"}


# ─── Dispatcher ───────────────────────────────────────────────────────────────

CALC_DISPATCH = {
    "bmi":           calc_bmi,
    "bsa":           calc_bsa,
    "ibw":           calc_ibw,
    "map":           calc_map,
    "pp":            calc_pp,
    "co_fick":       calc_co_fick,
    "cardiac_index": calc_cardiac_index,
    "svr":           calc_svr,
    "egfr":          calc_egfr,
    "fena":          calc_fena,
    "anion_gap":     calc_anion_gap,
    "corrected_na":  calc_corrected_na,
    "osmolality":    calc_osmolality,
    "chadsvasc":     calc_chadsvasc,
    "wells_dvt":     calc_wells_dvt,
    "aa_gradient":   calc_aa_gradient,
    "tidal_vol":     calc_tidal_vol,
    "do2":           calc_do2,
    "sofa":          calc_sofa,
    "apache2":       calc_apache2,
    "gcs":           calc_gcs,
    "meld":          calc_meld,
}


def run_calculator(calc_type: str, inputs: dict) -> dict:
    """Run a calculator by key. Raises ValueError for unknown types."""
    fn = CALC_DISPATCH.get(calc_type)
    if fn is None:
        raise ValueError(f"Unknown calculator: {calc_type!r}. Available: {list(CALC_DISPATCH)}")
    result = fn(inputs)
    # Ensure value is always float-compatible
    result["value"] = float(result["value"])
    return result
