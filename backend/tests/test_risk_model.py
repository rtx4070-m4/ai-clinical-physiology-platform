"""Tests for the ML risk model and risk engine."""
import pytest
from app.ml.risk_model import compute_risk_profile, ml_risk_probability


class TestMLRiskProbability:
    def test_low_risk_patient(self):
        prob = ml_risk_probability(sofa=0, apache2=5, map_val=90, egfr=85, lactate_proxy=1.1)
        assert 0.0 <= prob <= 1.0
        assert prob < 0.5

    def test_high_risk_patient(self):
        prob = ml_risk_probability(sofa=10, apache2=32, map_val=50, egfr=15, lactate_proxy=6.0)
        assert prob > 0.5

    def test_output_range(self):
        for sofa in [0, 5, 12]:
            for map_v in [45, 70, 100]:
                p = ml_risk_probability(sofa=sofa, map_val=map_v)
                assert 0.0 <= p <= 1.0


class TestComputeRiskProfile:
    def test_empty_results(self):
        risk = compute_risk_profile([])
        assert risk["cv_risk"] == 0
        assert risk["renal_risk"] == 0
        assert risk["alerts"] == []

    def test_critical_map_generates_danger_alert(self):
        risk = compute_risk_profile([{
            "calc_type": "map", "result_value": 55.0,
            "result_unit": "mmHg", "is_abnormal": True, "result_category": ""
        }])
        assert risk["cv_risk"] > 0
        assert any(a["type"] == "danger" for a in risk["alerts"])

    def test_ckd_stage5_generates_alert(self):
        risk = compute_risk_profile([{
            "calc_type": "egfr", "result_value": 12.0,
            "result_unit": "mL/min/1.73m2", "is_abnormal": True,
            "result_category": "G5 – Kidney failure"
        }])
        assert risk["renal_risk"] >= 80
        assert len(risk["alerts"]) >= 1

    def test_high_sofa_generates_septic_risk(self):
        risk = compute_risk_profile([{
            "calc_type": "sofa", "result_value": 8.0,
            "result_unit": "points", "is_abnormal": True,
            "result_category": "Estimated ICU mortality: 40–50%"
        }])
        assert risk["septic_risk"] >= 50

    def test_risk_capped_at_100(self):
        results = [
            {"calc_type": "map", "result_value": 45.0, "result_unit": "mmHg",
             "is_abnormal": True, "result_category": ""},
            {"calc_type": "sofa", "result_value": 20.0, "result_unit": "points",
             "is_abnormal": True, "result_category": ""},
            {"calc_type": "apache2", "result_value": 40.0, "result_unit": "points",
             "is_abnormal": True, "result_category": ""},
        ]
        risk = compute_risk_profile(results)
        assert risk["cv_risk"] <= 100
        assert risk["septic_risk"] <= 100
        assert risk["overall_risk"] <= 100

    def test_normal_values_no_alerts(self):
        results = [
            {"calc_type": "map", "result_value": 90.0, "result_unit": "mmHg",
             "is_abnormal": False, "result_category": "Adequate perfusion"},
            {"calc_type": "egfr", "result_value": 85.0, "result_unit": "mL/min/1.73m2",
             "is_abnormal": False, "result_category": "G1 – Normal"},
        ]
        risk = compute_risk_profile(results)
        assert len(risk["alerts"]) == 0
        assert risk["cv_risk"] == 0
        assert risk["renal_risk"] == 0

    def test_overall_risk_is_average(self):
        risk = compute_risk_profile([])
        assert risk["overall_risk"] == 0
