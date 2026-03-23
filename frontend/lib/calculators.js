/**
 * Frontend calculator definitions.
 * All calculations run in the browser for instant feedback;
 * results can also be sent to the backend for persistence.
 */

export const CALCULATORS = {
  bmi: {
    label: 'Body Mass Index (BMI)',
    category: 'Anthropometry',
    icon: '⚖️',
    fields: [
      { id: 'weight', label: 'Weight (kg)', min: 1,   max: 500, step: 0.1 },
      { id: 'height', label: 'Height (cm)', min: 50,  max: 250, step: 0.1 },
    ],
    calculate({ weight, height }) {
      const h   = height / 100
      const bmi = weight / (h * h)
      let cat
      if (bmi < 18.5)     cat = 'Underweight'
      else if (bmi < 25)  cat = 'Normal weight'
      else if (bmi < 30)  cat = 'Overweight'
      else if (bmi < 35)  cat = 'Obese Class I'
      else if (bmi < 40)  cat = 'Obese Class II'
      else                cat = 'Obese Class III'
      return { value: +bmi.toFixed(1), unit: 'kg/m²', category: cat, isAbnormal: bmi < 18.5 || bmi >= 25 }
    },
  },

  bsa: {
    label: 'Body Surface Area (BSA)',
    category: 'Anthropometry',
    icon: '📐',
    fields: [
      { id: 'weight', label: 'Weight (kg)', min: 1,  max: 500, step: 0.1 },
      { id: 'height', label: 'Height (cm)', min: 50, max: 250, step: 0.1 },
    ],
    calculate({ weight, height }) {
      const bsa = Math.sqrt((height * weight) / 3600)
      return { value: +bsa.toFixed(2), unit: 'm²', isAbnormal: bsa < 1.5 || bsa > 2.2 }
    },
  },

  ibw: {
    label: 'Ideal Body Weight (IBW)',
    category: 'Anthropometry',
    icon: '🏋️',
    fields: [
      { id: 'height', label: 'Height (cm)',            min: 100, max: 250, step: 0.1 },
      { id: 'sex',    label: 'Sex (1=Male, 0=Female)', min: 0,   max: 1,   step: 1   },
    ],
    calculate({ height, sex }) {
      const hIn = height / 2.54
      const base = sex === 1 ? 50 : 45.5
      const ibw  = Math.max(base + 2.3 * (hIn - 60), 0)
      return { value: +ibw.toFixed(1), unit: 'kg', isAbnormal: false,
        category: `Adjusted BW (×1.25): ${(ibw * 1.25).toFixed(1)} kg` }
    },
  },

  map: {
    label: 'Mean Arterial Pressure (MAP)',
    category: 'Cardiovascular',
    icon: '❤️',
    fields: [
      { id: 'sbp', label: 'Systolic BP (mmHg)',  min: 60,  max: 300, step: 1 },
      { id: 'dbp', label: 'Diastolic BP (mmHg)', min: 30,  max: 200, step: 1 },
    ],
    calculate({ sbp, dbp }) {
      const map = dbp + (sbp - dbp) / 3
      return { value: +map.toFixed(1), unit: 'mmHg',
        isAbnormal: map < 65 || map > 110,
        category: map < 65 ? 'Critically low – organ hypoperfusion risk' : map > 110 ? 'Hypertensive' : 'Adequate perfusion' }
    },
  },

  pp: {
    label: 'Pulse Pressure',
    category: 'Cardiovascular',
    icon: '💓',
    fields: [
      { id: 'sbp', label: 'Systolic BP (mmHg)',  min: 60, max: 300, step: 1 },
      { id: 'dbp', label: 'Diastolic BP (mmHg)', min: 30, max: 200, step: 1 },
    ],
    calculate({ sbp, dbp }) {
      const pp = sbp - dbp
      return { value: pp, unit: 'mmHg', isAbnormal: pp < 25 || pp > 60,
        category: pp < 25 ? 'Narrow PP' : pp > 60 ? 'Wide PP (aortic regurgitation?)' : 'Normal' }
    },
  },

  co_fick: {
    label: 'Cardiac Output – Fick',
    category: 'Cardiovascular',
    icon: '🫀',
    fields: [
      { id: 'vo2',  label: 'O₂ Consumption (mL/min)',     min: 50,  max: 1000, step: 1   },
      { id: 'cao2', label: 'Arterial O₂ Content (mL/dL)', min: 5,   max: 25,   step: 0.1 },
      { id: 'cvo2', label: 'Venous O₂ Content (mL/dL)',   min: 1,   max: 20,   step: 0.1 },
    ],
    calculate({ vo2, cao2, cvo2 }) {
      const co = vo2 / ((cao2 - cvo2) * 10)
      return { value: +co.toFixed(2), unit: 'L/min', isAbnormal: co < 4 || co > 8 }
    },
  },

  cardiac_index: {
    label: 'Cardiac Index (CI)',
    category: 'Cardiovascular',
    icon: '📊',
    fields: [
      { id: 'co',  label: 'Cardiac Output (L/min)', min: 1,   max: 15, step: 0.1  },
      { id: 'bsa', label: 'BSA (m²)',               min: 0.5, max: 3,  step: 0.01 },
    ],
    calculate({ co, bsa }) {
      const ci = co / bsa
      return { value: +ci.toFixed(2), unit: 'L/min/m²', isAbnormal: ci < 2.2 || ci > 4.0,
        category: ci < 2.2 ? 'Low CI – cardiogenic shock risk' : 'Normal CI' }
    },
  },

  svr: {
    label: 'Systemic Vascular Resistance',
    category: 'Cardiovascular',
    icon: '🔴',
    fields: [
      { id: 'map', label: 'MAP (mmHg)',             min: 40,  max: 150, step: 1   },
      { id: 'cvp', label: 'CVP (mmHg)',             min: 0,   max: 25,  step: 1   },
      { id: 'co',  label: 'Cardiac Output (L/min)', min: 1,   max: 15,  step: 0.1 },
    ],
    calculate({ map, cvp, co }) {
      const svr = ((map - cvp) * 80) / co
      return { value: +svr.toFixed(0), unit: 'dyn·s/cm⁵', isAbnormal: svr < 800 || svr > 1200,
        category: svr < 800 ? 'Low SVR – vasodilatory/septic shock' : svr > 1200 ? 'High SVR – increased afterload' : 'Normal' }
    },
  },

  egfr: {
    label: 'eGFR – CKD-EPI',
    category: 'Renal',
    icon: '🫘',
    fields: [
      { id: 'creatinine', label: 'Serum Creatinine (mg/dL)', min: 0.1, max: 20,  step: 0.01 },
      { id: 'age',        label: 'Age (years)',               min: 18,  max: 120, step: 1    },
      { id: 'sex',        label: 'Sex (1=Female, 0=Male)',    min: 0,   max: 1,   step: 1    },
    ],
    calculate({ creatinine, age, sex }) {
      const kappa = sex === 1 ? 0.7 : 0.9
      const alpha = sex === 1 ? -0.241 : -0.302
      const ratio = creatinine / kappa
      let egfr = 142 * Math.pow(Math.min(ratio, 1), alpha) * Math.pow(Math.max(ratio, 1), -1.2) * Math.pow(0.9938, age)
      if (sex === 1) egfr *= 1.012
      let stage
      if (egfr >= 90)      stage = 'G1 – Normal or high'
      else if (egfr >= 60) stage = 'G2 – Mildly decreased'
      else if (egfr >= 45) stage = 'G3a – Mildly-moderately decreased'
      else if (egfr >= 30) stage = 'G3b – Moderately-severely decreased'
      else if (egfr >= 15) stage = 'G4 – Severely decreased'
      else                 stage = 'G5 – Kidney failure'
      return { value: +egfr.toFixed(1), unit: 'mL/min/1.73 m²', category: stage, isAbnormal: egfr < 60 }
    },
  },

  fena: {
    label: 'Fractional Excretion of Na (FENa)',
    category: 'Renal',
    icon: '🧪',
    fields: [
      { id: 'uNa', label: 'Urine Na (mEq/L)',          min: 1,   max: 200, step: 1    },
      { id: 'pNa', label: 'Plasma Na (mEq/L)',          min: 100, max: 170, step: 1    },
      { id: 'uCr', label: 'Urine Creatinine (mg/dL)',   min: 1,   max: 500, step: 1    },
      { id: 'pCr', label: 'Plasma Creatinine (mg/dL)',  min: 0.1, max: 20,  step: 0.01 },
    ],
    calculate({ uNa, pNa, uCr, pCr }) {
      const fena = (uNa / pNa) / (uCr / pCr) * 100
      const cat  = fena < 1 ? 'Pre-renal AKI' : fena > 2 ? 'Intrinsic renal AKI (ATN)' : 'Indeterminate'
      return { value: +fena.toFixed(2), unit: '%', category: cat, isAbnormal: fena > 2 }
    },
  },

  anion_gap: {
    label: 'Anion Gap',
    category: 'Acid-Base',
    icon: '⚗️',
    fields: [
      { id: 'na',   label: 'Sodium (mEq/L)',      min: 100, max: 200, step: 1 },
      { id: 'cl',   label: 'Chloride (mEq/L)',    min: 50,  max: 150, step: 1 },
      { id: 'hco3', label: 'Bicarbonate (mEq/L)', min: 5,   max: 50,  step: 1 },
    ],
    calculate({ na, cl, hco3 }) {
      const ag = na - cl - hco3
      const cat = ag > 12 ? 'Elevated AG – consider MUDPILES' : ag < 3 ? 'Low AG – hypoalbuminemia?' : 'Normal'
      return { value: +ag.toFixed(1), unit: 'mEq/L', category: cat, isAbnormal: ag > 12 || ag < 3 }
    },
  },

  corrected_na: {
    label: 'Corrected Sodium (Hyperglycemia)',
    category: 'Electrolytes',
    icon: '🧂',
    fields: [
      { id: 'na',      label: 'Measured Na (mEq/L)', min: 100, max: 180, step: 1 },
      { id: 'glucose', label: 'Glucose (mg/dL)',      min: 70,  max: 2000, step: 1 },
    ],
    calculate({ na, glucose }) {
      const corrNa = na + 0.016 * (glucose - 100)
      return { value: +corrNa.toFixed(1), unit: 'mEq/L',
        isAbnormal: corrNa < 135 || corrNa > 145,
        category: corrNa < 135 ? 'Hyponatremia' : corrNa > 145 ? 'Hypernatremia' : 'Normal' }
    },
  },

  osmolality: {
    label: 'Serum Osmolality',
    category: 'Electrolytes',
    icon: '🔬',
    fields: [
      { id: 'na',      label: 'Sodium (mEq/L)',  min: 100, max: 180, step: 1 },
      { id: 'glucose', label: 'Glucose (mg/dL)', min: 70,  max: 2000, step: 1 },
      { id: 'bun',     label: 'BUN (mg/dL)',     min: 1,   max: 200, step: 1 },
    ],
    calculate({ na, glucose, bun }) {
      const osm = 2 * na + glucose / 18 + bun / 2.8
      return { value: +osm.toFixed(1), unit: 'mOsm/kg',
        isAbnormal: osm < 275 || osm > 295,
        category: osm < 275 ? 'Hypo-osmolality' : osm > 295 ? 'Hyper-osmolality' : 'Normal' }
    },
  },

  chadsvasc: {
    label: 'CHA₂DS₂-VASc Score',
    category: 'Cardiovascular Risk',
    icon: '🫁',
    fields: [
      { id: 'chf',    label: 'Heart Failure (0/1)',       min: 0, max: 1, step: 1 },
      { id: 'htn',    label: 'Hypertension (0/1)',         min: 0, max: 1, step: 1 },
      { id: 'age75',  label: 'Age ≥75 years (0/2)',        min: 0, max: 2, step: 1 },
      { id: 'dm',     label: 'Diabetes Mellitus (0/1)',    min: 0, max: 1, step: 1 },
      { id: 'stroke', label: 'Prior Stroke/TIA (0/2)',     min: 0, max: 2, step: 1 },
      { id: 'vasc',   label: 'Vascular Disease (0/1)',     min: 0, max: 1, step: 1 },
      { id: 'age65',  label: 'Age 65–74 years (0/1)',      min: 0, max: 1, step: 1 },
      { id: 'female', label: 'Female Sex Category (0/1)',  min: 0, max: 1, step: 1 },
    ],
    calculate(f) {
      const score = Object.values(f).reduce((a, b) => a + Number(b), 0)
      const annual = ['0%','1.3%','2.2%','3.2%','4.0%','6.7%','9.8%','9.6%','12.5%','15.2%']
      const pct    = annual[Math.min(score, 8)]
      const rec    = score === 0 ? 'Anticoagulation generally not indicated'
                   : score === 1 ? 'Consider anticoagulation'
                   : 'Anticoagulation recommended'
      return { value: score, unit: 'points',
        category: `${rec} | Annual stroke risk: ${pct}`,
        isAbnormal: score >= 2 }
    },
  },

  wells_dvt: {
    label: 'Wells DVT Score',
    category: 'Thrombosis',
    icon: '🦵',
    fields: [
      { id: 'cancer',     label: 'Active Cancer (0/1)',           min: 0,  max: 1, step: 1 },
      { id: 'paralysis',  label: 'Paralysis / Paresis (0/1)',     min: 0,  max: 1, step: 1 },
      { id: 'bedridden',  label: 'Bedridden >3 days (0/1)',       min: 0,  max: 1, step: 1 },
      { id: 'tenderness', label: 'Deep Vein Tenderness (0/1)',    min: 0,  max: 1, step: 1 },
      { id: 'swelling',   label: 'Entire Leg Swollen (0/1)',      min: 0,  max: 1, step: 1 },
      { id: 'calves',     label: 'Calf Swelling >3 cm (0/1)',     min: 0,  max: 1, step: 1 },
      { id: 'pitting',    label: 'Pitting Edema (0/1)',           min: 0,  max: 1, step: 1 },
      { id: 'collateral', label: 'Collateral Veins (0/1)',        min: 0,  max: 1, step: 1 },
      { id: 'alt_dx',     label: 'Alt Dx as likely (-2 or 0)',    min: -2, max: 0, step: 2 },
    ],
    calculate(f) {
      const score = Object.values(f).reduce((a, b) => a + Number(b), 0)
      const prob  = score <= 0 ? 'Low probability (<5%)'
                  : score <= 2 ? 'Moderate probability (~17%)'
                  : 'High probability (~53%)'
      return { value: score, unit: 'points', category: prob, isAbnormal: score > 0 }
    },
  },

  aa_gradient: {
    label: 'A-a Gradient',
    category: 'Respiratory',
    icon: '🫁',
    fields: [
      { id: 'fio2',  label: 'FiO₂ (0.21–1.0)',            min: 0.21, max: 1.0, step: 0.01 },
      { id: 'pco2',  label: 'PaCO₂ (mmHg)',               min: 10,   max: 100, step: 1    },
      { id: 'pao2',  label: 'PaO₂ (mmHg)',                min: 30,   max: 600, step: 1    },
      { id: 'patm',  label: 'Atmospheric Pressure (mmHg)', min: 500,  max: 800, step: 1    },
    ],
    calculate({ fio2, pco2, pao2, patm }) {
      const alv = fio2 * ((patm || 760) - 47) - pco2 / 0.8
      const aag = alv - pao2
      return { value: +aag.toFixed(1), unit: 'mmHg', isAbnormal: aag > 15,
        category: aag > 15 ? 'Elevated – V/Q mismatch / shunt / diffusion defect' : 'Normal' }
    },
  },

  tidal_vol: {
    label: 'Ideal Tidal Volume (ARDSnet)',
    category: 'Respiratory',
    icon: '💨',
    fields: [
      { id: 'height', label: 'Height (cm)',             min: 100, max: 250, step: 1 },
      { id: 'sex',    label: 'Sex (1=Male, 0=Female)',  min: 0,   max: 1,   step: 1 },
    ],
    calculate({ height, sex }) {
      const hIn = height / 2.54
      const ibw = Math.max((sex === 1 ? 50 : 45.5) + 2.3 * (hIn - 60), 0)
      const tv6 = Math.round(ibw * 6)
      const tv8 = Math.round(ibw * 8)
      return { value: tv6, unit: 'mL', isAbnormal: false,
        category: `6 mL/kg IBW: ${tv6} mL  |  8 mL/kg: ${tv8} mL  |  IBW: ${ibw.toFixed(1)} kg` }
    },
  },

  do2: {
    label: 'Oxygen Delivery (DO₂)',
    category: 'Respiratory',
    icon: '🫧',
    fields: [
      { id: 'co',   label: 'Cardiac Output (L/min)', min: 1,  max: 15,  step: 0.1 },
      { id: 'hgb',  label: 'Hemoglobin (g/dL)',      min: 1,  max: 25,  step: 0.1 },
      { id: 'sao2', label: 'SaO₂ (%)',               min: 50, max: 100, step: 0.1 },
      { id: 'pao2', label: 'PaO₂ (mmHg)',            min: 30, max: 600, step: 1   },
    ],
    calculate({ co, hgb, sao2, pao2 }) {
      const cao2 = (hgb * 1.34 * (sao2 / 100)) + (0.0031 * pao2)
      const do2  = co * cao2 * 10
      return { value: +do2.toFixed(0), unit: 'mL/min', isAbnormal: do2 < 520 || do2 > 720,
        category: do2 < 520 ? 'Inadequate DO₂ – tissue hypoxia risk' : 'Normal' }
    },
  },

  sofa: {
    label: 'SOFA Score',
    category: 'Critical Care',
    icon: '🏥',
    fields: [
      { id: 'pf',         label: 'Respiratory – PaO₂/FiO₂ score (0–4)', min: 0, max: 4, step: 1 },
      { id: 'platelets',  label: 'Coagulation – Platelets score (0–4)',  min: 0, max: 4, step: 1 },
      { id: 'bilirubin',  label: 'Liver – Bilirubin score (0–4)',        min: 0, max: 4, step: 1 },
      { id: 'cv',         label: 'Cardiovascular score (0–4)',           min: 0, max: 4, step: 1 },
      { id: 'gcs_s',      label: 'CNS – GCS score (0–4)',                min: 0, max: 4, step: 1 },
      { id: 'creatinine', label: 'Renal – Creatinine score (0–4)',       min: 0, max: 4, step: 1 },
    ],
    calculate(f) {
      const score = Object.values(f).reduce((a, b) => a + Number(b), 0)
      const m = score < 1 ? '<10%' : score <= 6 ? '10–20%' : score <= 9 ? '15–20%'
              : score <= 11 ? '40–50%' : score <= 14 ? '50–60%' : '>80%'
      return { value: score, unit: 'points', category: `Est. ICU mortality: ${m}`, isAbnormal: score >= 2 }
    },
  },

  apache2: {
    label: 'APACHE II Score',
    category: 'Critical Care',
    icon: '⚠️',
    fields: [
      { id: 'age_pts', label: 'Age Points (0–6)',              min: 0, max: 6,  step: 1 },
      { id: 'aps',     label: 'Acute Physiology Score (0–60)', min: 0, max: 60, step: 1 },
      { id: 'chr_pts', label: 'Chronic Health Points (0–5)',   min: 0, max: 5,  step: 1 },
    ],
    calculate({ age_pts, aps, chr_pts }) {
      const score = Number(age_pts) + Number(aps) + Number(chr_pts)
      const m = score < 10 ? '~4%' : score < 20 ? '~15%' : score < 30 ? '~30%'
              : score < 35 ? '~65%' : '>80%'
      return { value: score, unit: 'points', category: `Predicted mortality: ${m}`, isAbnormal: score > 20 }
    },
  },

  gcs: {
    label: 'Glasgow Coma Scale (GCS)',
    category: 'Neurology',
    icon: '🧠',
    fields: [
      { id: 'eye',    label: 'Eye Opening (1–4)',     min: 1, max: 4, step: 1 },
      { id: 'verbal', label: 'Verbal Response (1–5)', min: 1, max: 5, step: 1 },
      { id: 'motor',  label: 'Motor Response (1–6)',  min: 1, max: 6, step: 1 },
    ],
    calculate({ eye, verbal, motor }) {
      const score = Number(eye) + Number(verbal) + Number(motor)
      const sev = score <= 8  ? 'Severe TBI / Coma'
                : score <= 12 ? 'Moderate TBI'
                : score <= 14 ? 'Mild TBI'
                : 'Normal (15)'
      return { value: score, unit: 'points', category: sev, isAbnormal: score < 15 }
    },
  },

  meld: {
    label: 'MELD-Na Score',
    category: 'Hepatology',
    icon: '🟡',
    fields: [
      { id: 'bilirubin',  label: 'Bilirubin (mg/dL)',  min: 0.1, max: 50,  step: 0.1  },
      { id: 'inr',        label: 'INR',                min: 0.5, max: 15,  step: 0.01 },
      { id: 'creatinine', label: 'Creatinine (mg/dL)', min: 0.1, max: 20,  step: 0.01 },
      { id: 'sodium',     label: 'Sodium (mEq/L)',     min: 100, max: 160, step: 1    },
    ],
    calculate({ bilirubin, inr, creatinine, sodium }) {
      const b   = Math.max(bilirubin, 1)
      const i   = Math.max(inr, 1)
      const cr  = Math.min(Math.max(creatinine, 1), 4)
      const na  = Math.min(Math.max(sodium, 125), 137)
      const m   = 3.78 * Math.log(b) + 11.2 * Math.log(i) + 9.57 * Math.log(cr) + 6.43
      const mna = m + 1.32 * (137 - na) - (0.033 * m * (137 - na))
      const cat = mna < 15  ? 'Low priority'
                : mna < 25  ? 'Active transplant candidate'
                : 'High priority – urgent transplant evaluation'
      return { value: +mna.toFixed(1), unit: 'points', category: cat, isAbnormal: mna >= 15 }
    },
  },
}

export const CATEGORIES = [...new Set(Object.values(CALCULATORS).map((c) => c.category))]
