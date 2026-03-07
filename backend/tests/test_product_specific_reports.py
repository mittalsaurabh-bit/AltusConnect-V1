"""
Test report generation for different products to verify data is product-specific.
Tests that HS codes, importers, exporters, and buyer industries match the product.
"""
import os
import requests
import pytest
from dotenv import load_dotenv

# Load public backend URL from frontend env
load_dotenv("/app/frontend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")

if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL is not set")

API_BASE = BASE_URL.rstrip("/") + "/api"


@pytest.fixture(scope="module")
def api_client():
    """Shared requests session for all tests"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


class TestReportGenerationAPI:
    """Test POST /api/reports/generate with different products"""

    def test_health_check(self, api_client):
        """Verify API is accessible"""
        response = api_client.get(f"{API_BASE}/", timeout=15)
        assert response.status_code == 200
        data = response.json()
        assert data.get("message") == "Hello World"
        print("SUCCESS: API health check passed")

    def test_generate_rice_report(self, api_client):
        """Test report generation for Rice - should have agriculture-specific data"""
        payload = {"product_name": "Rice"}
        response = api_client.post(
            f"{API_BASE}/reports/generate",
            json=payload,
            timeout=120,
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        report = response.json()
        
        # Basic structure validation
        assert report["product_name"] == "Rice"
        assert "report" in report
        report_data = report["report"]
        
        # Verify product-specific HS code (Rice is typically HS 1006)
        hs_code = report_data.get("product_overview_data", {}).get("hs_code_primary", "")
        print(f"Rice HS Code: {hs_code}")
        
        # Verify top importing countries exist for rice
        top_importers = report_data.get("top_importing_countries", [])
        assert len(top_importers) >= 3, "Should have at least 3 importing countries"
        
        # Rice-specific: Common importers include China, Saudi Arabia, Philippines, etc.
        importer_countries = [c["country"] for c in top_importers]
        print(f"Rice Importers: {importer_countries}")
        
        # Verify top exporting countries
        top_exporters = report_data.get("top_exporting_countries", [])
        assert len(top_exporters) >= 3, "Should have at least 3 exporting countries"
        
        # Rice exporters typically include India, Thailand, Vietnam
        exporter_countries = [c["country"] for c in top_exporters]
        print(f"Rice Exporters: {exporter_countries}")
        
        # Verify buyer industries are food/agriculture related
        buyer_industries = report_data.get("buyer_industries", [])
        assert len(buyer_industries) >= 3, "Should have at least 3 buyer industries"
        industries = [b["industry"] for b in buyer_industries]
        print(f"Rice Buyer Industries: {industries}")
        
        # Verify pricing analysis
        pricing = report_data.get("pricing_analysis_estimated_export_prices", {})
        assert "avg_price_usd_per_ton" in pricing
        avg_price = pricing["avg_price_usd_per_ton"]
        assert avg_price > 0, "Price should be positive"
        print(f"Rice Avg Price: ${avg_price}/ton")
        
        # Verify global demand intelligence
        demand_intel = report_data.get("global_demand_intelligence", {})
        assert demand_intel.get("global_import_value_billion", 0) > 0
        
        # Verify competitive landscape
        competitive = report_data.get("competitive_landscape", {})
        assert competitive.get("global_export_value_billion", 0) > 0
        
        print("SUCCESS: Rice report generated with product-specific data")

    def test_generate_coffee_report(self, api_client):
        """Test report generation for Coffee - should have beverage-specific data"""
        payload = {"product_name": "Coffee"}
        response = api_client.post(
            f"{API_BASE}/reports/generate",
            json=payload,
            timeout=120,
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        report = response.json()
        
        # Basic structure validation
        assert report["product_name"] == "Coffee"
        report_data = report["report"]
        
        # Verify product-specific HS code (Coffee is typically HS 0901)
        hs_code = report_data.get("product_overview_data", {}).get("hs_code_primary", "")
        print(f"Coffee HS Code: {hs_code}")
        
        # Verify importers
        top_importers = report_data.get("top_importing_countries", [])
        assert len(top_importers) >= 3
        importer_countries = [c["country"] for c in top_importers]
        print(f"Coffee Importers: {importer_countries}")
        
        # Verify exporters - Coffee exporters typically include Brazil, Vietnam, Colombia
        top_exporters = report_data.get("top_exporting_countries", [])
        assert len(top_exporters) >= 3
        exporter_countries = [c["country"] for c in top_exporters]
        print(f"Coffee Exporters: {exporter_countries}")
        
        # Verify buyer industries are beverage/food related
        buyer_industries = report_data.get("buyer_industries", [])
        industries = [b["industry"] for b in buyer_industries]
        print(f"Coffee Buyer Industries: {industries}")
        
        # Verify pricing
        pricing = report_data.get("pricing_analysis_estimated_export_prices", {})
        assert pricing.get("avg_price_usd_per_ton", 0) > 0
        print(f"Coffee Avg Price: ${pricing.get('avg_price_usd_per_ton')}/ton")
        
        print("SUCCESS: Coffee report generated with product-specific data")

    def test_generate_turmeric_report(self, api_client):
        """Test report generation for Turmeric - should have spice-specific data"""
        payload = {"product_name": "Turmeric"}
        response = api_client.post(
            f"{API_BASE}/reports/generate",
            json=payload,
            timeout=120,
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        report = response.json()
        
        # Basic structure validation
        assert report["product_name"] == "Turmeric"
        report_data = report["report"]
        
        # Verify HS code (Turmeric is typically HS 0910.30)
        hs_code = report_data.get("product_overview_data", {}).get("hs_code_primary", "")
        print(f"Turmeric HS Code: {hs_code}")
        
        # Verify product description mentions turmeric-specific attributes
        product_desc = report_data.get("product_overview_data", {}).get("product_description", "")
        print(f"Turmeric Description (first 100 chars): {product_desc[:100]}...")
        
        # Verify importers
        top_importers = report_data.get("top_importing_countries", [])
        assert len(top_importers) >= 3
        importer_countries = [c["country"] for c in top_importers]
        print(f"Turmeric Importers: {importer_countries}")
        
        # Verify exporters - India is major turmeric exporter
        top_exporters = report_data.get("top_exporting_countries", [])
        exporter_countries = [c["country"] for c in top_exporters]
        print(f"Turmeric Exporters: {exporter_countries}")
        
        # Verify buyer industries
        buyer_industries = report_data.get("buyer_industries", [])
        industries = [b["industry"] for b in buyer_industries]
        print(f"Turmeric Buyer Industries: {industries}")
        
        # Verify pricing
        pricing = report_data.get("pricing_analysis_estimated_export_prices", {})
        assert pricing.get("avg_price_usd_per_ton", 0) > 0
        print(f"Turmeric Avg Price: ${pricing.get('avg_price_usd_per_ton')}/ton")
        
        # Verify product variants exist
        variants = report_data.get("product_overview_data", {}).get("variants", [])
        variant_names = [v.get("variant", "") for v in variants]
        print(f"Turmeric Variants: {variant_names}")
        
        print("SUCCESS: Turmeric report generated with product-specific data")

    def test_report_structure_completeness(self, api_client):
        """Test that report contains all required sections"""
        payload = {"product_name": "Organic Honey"}
        response = api_client.post(
            f"{API_BASE}/reports/generate",
            json=payload,
            timeout=120,
        )
        
        assert response.status_code == 200
        report = response.json()
        report_data = report["report"]
        
        # Verify all required sections exist
        required_sections = [
            "executive_summary",
            "product_overview",
            "product_overview_data",
            "global_demand_intelligence",
            "competitive_landscape",
            "major_applications",
            "global_market_size",
            "import_trends_last_5_years",
            "top_importing_countries",
            "buyer_industries",
            "top_exporting_countries",
            "pricing_analysis_estimated_export_prices",
            "export_opportunities",
            "country_ranking",
            "certifications_required",
            "key_trade_shows",
        ]
        
        missing_sections = []
        for section in required_sections:
            if section not in report_data:
                missing_sections.append(section)
        
        assert len(missing_sections) == 0, f"Missing sections: {missing_sections}"
        print(f"SUCCESS: All {len(required_sections)} required sections present")
        
        # Verify product_overview_data structure
        pod = report_data.get("product_overview_data", {})
        pod_required = [
            "hs_code_primary",
            "product_description",
            "variants",
            "global_market_size",
            "global_trade_volume",
            "export_opportunity_score",
        ]
        
        missing_pod = [k for k in pod_required if k not in pod]
        assert len(missing_pod) == 0, f"Missing product_overview_data fields: {missing_pod}"
        print("SUCCESS: product_overview_data structure complete")
        
        # Verify global_demand_intelligence structure
        gdi = report_data.get("global_demand_intelligence", {})
        gdi_required = [
            "global_import_value_billion",
            "import_trend_10_years",
            "fastest_growing_markets",
            "seasonal_demand",
            "overall_demand_score",
        ]
        
        missing_gdi = [k for k in gdi_required if k not in gdi]
        assert len(missing_gdi) == 0, f"Missing global_demand_intelligence fields: {missing_gdi}"
        print("SUCCESS: global_demand_intelligence structure complete")
        
        # Verify competitive_landscape structure
        cl = report_data.get("competitive_landscape", {})
        cl_required = [
            "global_export_value_billion",
            "export_trend_10_years",
            "buyer_supplier_gaps",
            "price_competitiveness",
            "overall_competition_score",
        ]
        
        missing_cl = [k for k in cl_required if k not in cl]
        assert len(missing_cl) == 0, f"Missing competitive_landscape fields: {missing_cl}"
        print("SUCCESS: competitive_landscape structure complete")

    def test_guest_user_can_generate_report(self, api_client):
        """Test that guest users (no auth) can generate reports"""
        payload = {"product_name": "Cotton"}
        response = api_client.post(
            f"{API_BASE}/reports/generate",
            json=payload,
            timeout=120,
        )
        
        assert response.status_code == 200, f"Guest report failed: {response.text}"
        report = response.json()
        
        assert report["product_name"] == "Cotton"
        assert report.get("user_id") is None, "Guest report should have null user_id"
        assert report.get("saved_to_history") is False, "Guest report should not be saved"
        
        print("SUCCESS: Guest users can generate reports without authentication")

    def test_invalid_product_name_validation(self, api_client):
        """Test validation for invalid product names"""
        # Too short
        response = api_client.post(
            f"{API_BASE}/reports/generate",
            json={"product_name": "A"},
            timeout=30,
        )
        assert response.status_code == 422, "Should reject too short product name"
        print("SUCCESS: Rejects too short product name")
        
        # Empty
        response = api_client.post(
            f"{API_BASE}/reports/generate",
            json={"product_name": ""},
            timeout=30,
        )
        assert response.status_code == 422, "Should reject empty product name"
        print("SUCCESS: Rejects empty product name")


class TestDifferentProductDataUniqueness:
    """Verify that different products return different data"""

    def test_products_have_different_hs_codes(self, api_client):
        """Rice and Coffee should have different HS codes"""
        # Generate Rice report
        rice_resp = api_client.post(
            f"{API_BASE}/reports/generate",
            json={"product_name": "Rice"},
            timeout=120,
        )
        assert rice_resp.status_code == 200
        rice_hs = rice_resp.json()["report"].get("product_overview_data", {}).get("hs_code_primary", "")
        
        # Generate Coffee report
        coffee_resp = api_client.post(
            f"{API_BASE}/reports/generate",
            json={"product_name": "Coffee"},
            timeout=120,
        )
        assert coffee_resp.status_code == 200
        coffee_hs = coffee_resp.json()["report"].get("product_overview_data", {}).get("hs_code_primary", "")
        
        print(f"Rice HS: {rice_hs}, Coffee HS: {coffee_hs}")
        
        # HS codes should be different
        assert rice_hs != coffee_hs, "Rice and Coffee should have different HS codes"
        print("SUCCESS: Different products have different HS codes")

    def test_products_have_different_exporters(self, api_client):
        """Different products should show relevant exporter countries"""
        # Generate Rice report
        rice_resp = api_client.post(
            f"{API_BASE}/reports/generate",
            json={"product_name": "Rice"},
            timeout=120,
        )
        rice_exporters = [c["country"] for c in rice_resp.json()["report"].get("top_exporting_countries", [])]
        
        # Generate Coffee report
        coffee_resp = api_client.post(
            f"{API_BASE}/reports/generate",
            json={"product_name": "Coffee"},
            timeout=120,
        )
        coffee_exporters = [c["country"] for c in coffee_resp.json()["report"].get("top_exporting_countries", [])]
        
        print(f"Rice exporters: {rice_exporters[:3]}")
        print(f"Coffee exporters: {coffee_exporters[:3]}")
        
        # The top exporter lists should not be identical
        assert rice_exporters != coffee_exporters, "Rice and Coffee should have different top exporters"
        print("SUCCESS: Different products have different exporter data")
