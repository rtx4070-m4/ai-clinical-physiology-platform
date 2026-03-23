"""
Unit tests for all physiology calculators.
Run: pytest tests/ -v
"""
import pytest
from app.calculators import run_calculator


# ─── BMI ─────────────────────────────────────────────────────────────────────

class TestBMI:
    def test_normal_bmi(self):
        r = run_calculator("bmi", {"weight": 70, "height": 175})
        assert abs(r["value"] - 22.9) < 0.2
        assert r["isAbnormal"] is False
        assert "Normal" in r["category"]

    def test_underweight(self):
        r = run_calculator("bmi", {"weight": 45, "height": 175})
        assert r["isAbnormal"] is True
        assert "Underweight" in r["category"]

    def test_obese_class1(self):
        r = run_calculator("bmi", {"weight": 95, "height": 175})
        assert r["isAbnormal"] is True
        assert "Obese" in r["category"]

    def test_obese_class3(self):
        r = run_calculator("bmi", {"weight": 150, "height": 170})
        assert r["value"] > 40
        assert "Class III" in r["category"]


# ─── BSA ─────────────────────────────────────────────────────────────────────

class TestBSA:
    def test_typical_adult(self):
        r = run_calculator("bsa", {"weight": 70, "height": 175})
        assert abs(r["value"] - 1.85) < 0.1
        assert r["isAbnormal"] is False

    def test_small_adult(self):
        r = run_calculator("bsa", {"weight": 45, "height": 155})
        assert r["value"] < 1.5
        assert r["isAbnormal"] is True


# ─── IBW ─────────────────────────────────────────────────────────────────────

class TestIBW:
    def test_male_ibw(self):
        r = run_calculator("ibw", {"height": 175, "sex": 1})
        assert abs(r["value"] - 68.9) < 1.0

    def test_female_ibw(self):
        r = run_calculator("ibw", {"height": 165, "sex": 0})
        assert abs(r["value"] - 57.6) < 1.0

    def test_short_patient_no_negative(self):
        r = run_calculator("ibw", {"height": 140, "sex": 1})
        assert r["value"] >= 0


# ─── MAP ─────────────────────────────────────────────────────────────────────

class TestMAP:
    def test_normal_map(self):
        r = run_calculator("map", {"sbp": 120, "dbp": 80})
        assert abs(r["value"] - 93.3) < 0.5
        assert r["isAbnormal"] is False

    def test_critically_low_map(self):
        r = run_calculator("map", {"sbp": 80, "dbp": 45})
        assert r["value"] < 65
        assert r["isAbnormal"] is True

    def test_hypertensive_map(self):
        r = run_calculator("map", {"sbp": 200, "dbp": 120})
        assert r["isAbnormal"] is True


# ─── Pulse Pressure ───────────────────────────────────────────────────────────

class TestPulsePressure:
    def test_normal_pp(self):
        r = run_calculator("pp", {"sbp": 120, "dbp": 80})
        assert r["value"] == 40
        assert r["isAbnormal"] is False

    def test_narrow_pp(self):
        r = run_calculator("pp", {"sbp": 95, "dbp": 80})
        assert r["value"] < 25
        assert r["isAbnormal"] is True

    def test_wide_pp(self):
        r = run_calculator("pp", {"sbp": 160, "dbp": 60})
        assert r["value"] > 60
        assert r["isAbnormal"] is True


# ─── eGFR ─────────────────────────────────────────────────────────────────────

class TestEGFR:
    def test_normal_male(self):
        r = run_calculator("egfr", {"creatinine": 1.0, "age": 40, "sex": 0})
        assert r["value"] > 60
        assert r["isAbnormal"] is False

    def test_ckd_stage3(self):
        r = run_calculator("egfr", {"creatinine": 2.0, "age": 60, "sex": 0})
        assert r["value"] < 60
        assert r["isAbnormal"] is True

    def test_ckd_stage5(self):
        r = run_calculator("egfr", {"creatinine": 8.0, "age": 65, "sex": 0})
        assert r["value"] < 15
        assert "G5" in r["category"]

    def test_female_correction(self):
        male = run_calculator("egfr", {"creatinine": 1.0, "age": 50, "sex": 0})
        female = run_calculator("egfr", {"creatinine": 1.0, "age": 50, "sex": 1})
        assert female["value"] > male["value"]  # female multiplier 1.012


# ─── FENa ─────────────────────────────────────────────────────────────────────

class TestFENa:
    def test_prerenal(self):
        r = run_calculator("fena", {"uNa": 10, "pNa": 140, "uCr": 120, "pCr": 1.5})
        assert r["value"] < 1
        assert "Pre-renal" in r["category"]
        assert r["isAbnormal"] is False

    def test_intrinsic_atn(self):
        r = run_calculator("fena", {"uNa": 60, "pNa": 138, "uCr": 40, "pCr": 2.0})
        assert r["value"] > 2
        assert "Intrinsic" in r["category"]
        assert r["isAbnormal"] is True


# ─── Anion Gap ────────────────────────────────────────────────────────────────

class TestAnionGap:
    def test_normal_ag(self):
        r = run_calculator("anion_gap", {"na": 140, "cl": 104, "hco3": 25})
        assert r["value"] == 11
        assert r["isAbnormal"] is False

    def test_elevated_ag(self):
        r = run_calculator("anion_gap", {"na": 140, "cl": 100, "hco3": 15})
        assert r["value"] == 25
        assert r["isAbnormal"] is True

    def test_low_ag(self):
        r = run_calculator("anion_gap", {"na": 138, "cl": 110, "hco3": 27})
        assert r["value"] < 3
        assert r["isAbnormal"] is True


# ─── Corrected Na ─────────────────────────────────────────────────────────────

class TestCorrectedNa:
    def test_hyperglycemia_correction(self):
        r = run_calculator("corrected_na", {"na": 130, "glucose": 500})
        assert r["value"] > 130
        assert abs(r["value"] - 136.4) < 0.5

    def test_euglycemia_no_change(self):
        r = run_calculator("corrected_na", {"na": 138, "glucose": 100})
        assert r["value"] == 138.0


# ─── Osmolality ───────────────────────────────────────────────────────────────

class TestOsmolality:
    def test_normal_osm(self):
        r = run_calculator("osmolality", {"na": 140, "glucose": 90, "bun": 14})
        assert 275 <= r["value"] <= 295
        assert r["isAbnormal"] is False

    def test_hyperosmolality(self):
        r = run_calculator("osmolality", {"na": 155, "glucose": 600, "bun": 40})
        assert r["value"] > 295
        assert r["isAbnormal"] is True


# ─── SOFA ─────────────────────────────────────────────────────────────────────

class TestSOFA:
    def test_zero_sofa(self):
        r = run_calculator("sofa", {"pf": 0, "platelets": 0, "bilirubin": 0,
                                    "cv": 0, "gcs_s": 0, "creatinine": 0})
        assert r["value"] == 0
        assert r["isAbnormal"] is False

    def test_high_sofa(self):
        r = run_calculator("sofa", {"pf": 4, "platelets": 4, "bilirubin": 4,
                                    "cv": 4, "gcs_s": 4, "creatinine": 4})
        assert r["value"] == 24
        assert r["isAbnormal"] is True
        assert "80" in r["category"]

    def test_moderate_sofa(self):
        r = run_calculator("sofa", {"pf": 2, "platelets": 1, "bilirubin": 1,
                                    "cv": 2, "gcs_s": 1, "creatinine": 1})
        assert r["value"] == 8
        assert r["isAbnormal"] is True


# ─── APACHE II ────────────────────────────────────────────────────────────────

class TestAPACHE2:
    def test_low_risk(self):
        r = run_calculator("apache2", {"age_pts": 2, "aps": 5, "chr_pts": 0})
        assert r["value"] == 7
        assert r["isAbnormal"] is False

    def test_high_risk(self):
        r = run_calculator("apache2", {"age_pts": 6, "aps": 35, "chr_pts": 5})
        assert r["value"] == 46
        assert r["isAbnormal"] is True
        assert "80" in r["category"]


# ─── GCS ─────────────────────────────────────────────────────────────────────

class TestGCS:
    def test_normal_gcs(self):
        r = run_calculator("gcs", {"eye": 4, "verbal": 5, "motor": 6})
        assert r["value"] == 15
        assert r["isAbnormal"] is False

    def test_severe_tbi(self):
        r = run_calculator("gcs", {"eye": 1, "verbal": 1, "motor": 2})
        assert r["value"] == 4
        assert r["isAbnormal"] is True
        assert "Severe" in r["category"]

    def test_moderate_tbi(self):
        r = run_calculator("gcs", {"eye": 3, "verbal": 3, "motor": 4})
        assert r["value"] == 10
        assert "Moderate" in r["category"]


# ─── CHA₂DS₂-VASc ────────────────────────────────────────────────────────────

class TestCHADSVASc:
    def test_zero_score(self):
        r = run_calculator("chadsvasc", {
            "chf": 0, "htn": 0, "age75": 0, "dm": 0,
            "stroke": 0, "vasc": 0, "age65": 0, "female": 0
        })
        assert r["value"] == 0
        assert r["isAbnormal"] is False

    def test_high_score(self):
        r = run_calculator("chadsvasc", {
            "chf": 1, "htn": 1, "age75": 2, "dm": 1,
            "stroke": 2, "vasc": 1, "age65": 0, "female": 1
        })
        assert r["value"] == 9
        assert r["isAbnormal"] is True


# ─── Wells DVT ───────────────────────────────────────────────────────────────

class TestWellsDVT:
    def test_low_probability(self):
        r = run_calculator("wells_dvt", {
            "cancer": 0, "paralysis": 0, "bedridden": 0, "tenderness": 0,
            "swelling": 0, "calves": 0, "pitting": 0, "collateral": 0, "alt_dx": -2
        })
        assert r["value"] == -2
        assert "Low" in r["category"]

    def test_high_probability(self):
        r = run_calculator("wells_dvt", {
            "cancer": 1, "paralysis": 1, "bedridden": 1, "tenderness": 1,
            "swelling": 1, "calves": 1, "pitting": 1, "collateral": 1, "alt_dx": 0
        })
        assert r["value"] == 8
        assert "High" in r["category"]


# ─── A-a Gradient ─────────────────────────────────────────────────────────────

class TestAAGradient:
    def test_normal_gradient(self):
        r = run_calculator("aa_gradient", {
            "fio2": 0.21, "pco2": 40, "pao2": 95, "patm": 760
        })
        assert r["isAbnormal"] is False

    def test_elevated_gradient(self):
        r = run_calculator("aa_gradient", {
            "fio2": 1.0, "pco2": 40, "pao2": 100, "patm": 760
        })
        assert r["isAbnormal"] is True


# ─── O2 Delivery ─────────────────────────────────────────────────────────────

class TestDO2:
    def test_normal_do2(self):
        r = run_calculator("do2", {"co": 5, "hgb": 14, "sao2": 98, "pao2": 95})
        assert 520 <= r["value"] <= 720
        assert r["isAbnormal"] is False

    def test_low_do2(self):
        r = run_calculator("do2", {"co": 2.5, "hgb": 7, "sao2": 88, "pao2": 55})
        assert r["value"] < 520
        assert r["isAbnormal"] is True


# ─── MELD ─────────────────────────────────────────────────────────────────────

class TestMELD:
    def test_low_meld(self):
        r = run_calculator("meld", {"bilirubin": 1.2, "inr": 1.1, "creatinine": 0.9, "sodium": 138})
        assert r["value"] < 15
        assert r["isAbnormal"] is False

    def test_high_meld(self):
        r = run_calculator("meld", {"bilirubin": 15, "inr": 3.5, "creatinine": 3.8, "sodium": 127})
        assert r["value"] >= 25
        assert r["isAbnormal"] is True


# ─── Tidal Volume ─────────────────────────────────────────────────────────────

class TestTidalVolume:
    def test_male_180cm(self):
        r = run_calculator("tidal_vol", {"height": 180, "sex": 1})
        # IBW male 180cm ≈ 75.9kg, TV6 ≈ 455 mL
        assert 400 <= r["value"] <= 520

    def test_female_160cm(self):
        r = run_calculator("tidal_vol", {"height": 160, "sex": 0})
        assert r["value"] > 0
        assert r["isAbnormal"] is False


# ─── SVR ──────────────────────────────────────────────────────────────────────

class TestSVR:
    def test_normal_svr(self):
        r = run_calculator("svr", {"map": 90, "cvp": 5, "co": 5})
        assert 800 <= r["value"] <= 1200
        assert r["isAbnormal"] is False

    def test_low_svr_septic_shock(self):
        r = run_calculator("svr", {"map": 65, "cvp": 3, "co": 8})
        assert r["value"] < 800
        assert r["isAbnormal"] is True

    def test_high_svr(self):
        r = run_calculator("svr", {"map": 110, "cvp": 8, "co": 3})
        assert r["value"] > 1200
        assert r["isAbnormal"] is True


# ─── Cardiac Index ────────────────────────────────────────────────────────────

class TestCardiacIndex:
    def test_normal_ci(self):
        r = run_calculator("cardiac_index", {"co": 5.5, "bsa": 1.8})
        assert r["isAbnormal"] is False

    def test_low_ci(self):
        r = run_calculator("cardiac_index", {"co": 3.0, "bsa": 1.9})
        assert r["isAbnormal"] is True


# ─── Unknown calculator ───────────────────────────────────────────────────────

class TestErrors:
    def test_unknown_calculator(self):
        with pytest.raises(ValueError, match="Unknown calculator"):
            run_calculator("totally_fake", {})

    def test_returns_float_value(self):
        r = run_calculator("bmi", {"weight": 70, "height": 175})
        assert isinstance(r["value"], float)
