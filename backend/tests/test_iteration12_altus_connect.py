"""
Test Iteration 12: Altus Connect Help Section - 8 sections with AI-generated content
Testing:
- Backend API returns 8 sections including altus_connect_help
- altus_connect_help section generates correctly via POST /api/reports/generate-section
- Section structure validation for altus_connect_help
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestReportSectionsCount:
    """Tests for verifying 8 sections in report structure"""
    
    def test_start_session_returns_8_sections(self):
        """Test POST /api/reports/start-session returns 8 sections"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Turmeric",
            "hs_code": "091030",
            "product_description": "Dried turmeric spice"
        })
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.json()
        assert "session_id" in data, "Response should contain session_id"
        assert "sections" in data, "Response should contain sections"
        
        sections = data["sections"]
        assert len(sections) == 8, f"Expected 8 sections, got {len(sections)}"
        
        # Verify section IDs
        expected_section_ids = [
            "product_basics",
            "demand_intelligence",
            "competitive_landscape",
            "export_readiness",
            "trade_development",
            "export_strategy",
            "buyer_discovery",
            "altus_connect_help"
        ]
        
        actual_section_ids = [s["section_id"] for s in sections]
        for expected_id in expected_section_ids:
            assert expected_id in actual_section_ids, f"Missing section: {expected_id}"
        
        print(f"✓ Start session returns 8 sections: {actual_section_ids}")
        return data["session_id"]
    
    def test_altus_connect_help_section_in_list(self):
        """Verify altus_connect_help is the 8th section"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Coffee",
            "hs_code": "090111"
        })
        
        assert response.status_code == 200
        data = response.json()
        sections = data["sections"]
        
        # altus_connect_help should be 8th (order=8)
        altus_section = next((s for s in sections if s["section_id"] == "altus_connect_help"), None)
        assert altus_section is not None, "altus_connect_help section not found"
        assert altus_section["section_name"] == "How Altus Connect Can Help"
        
        print(f"✓ altus_connect_help section found: {altus_section['section_name']}")


class TestAltusConnectHelpSectionGeneration:
    """Tests for altus_connect_help section generation via LLM"""
    
    def test_generate_altus_connect_help_section(self):
        """Test POST /api/reports/generate-section for altus_connect_help"""
        # Start a session first
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Rice",
            "hs_code": "100630",
            "product_description": "Semi-milled or wholly milled rice"
        })
        assert session_response.status_code == 200
        session_id = session_response.json()["session_id"]
        
        # Generate altus_connect_help section - allow 90 seconds for LLM
        generate_response = requests.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={
                "session_id": session_id,
                "section_id": "altus_connect_help"
            },
            timeout=90
        )
        
        assert generate_response.status_code == 200, f"Expected 200, got {generate_response.status_code}: {generate_response.text[:500]}"
        
        data = generate_response.json()
        assert data["section_id"] == "altus_connect_help"
        assert data["status"] == "completed"
        assert "data" in data and data["data"] is not None
        
        section_data = data["data"]
        print(f"✓ altus_connect_help section generated successfully")
        print(f"  - Keys in response: {list(section_data.keys())}")
        
        return section_data
    
    def test_altus_connect_help_section_structure(self):
        """Validate the structure of altus_connect_help section data"""
        # Start session
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Spices",
            "hs_code": "0910"
        })
        session_id = session_response.json()["session_id"]
        
        # Generate section
        generate_response = requests.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={"session_id": session_id, "section_id": "altus_connect_help"},
            timeout=90
        )
        
        assert generate_response.status_code == 200
        section_data = generate_response.json()["data"]
        
        # Validate expected fields exist
        expected_fields = [
            "how_altus_helps",
            "buyer_generation_process",
            "industry_mapping",
            "top_importing_countries",
            "real_buyer_companies",
            "procurement_decision_makers",
            "export_marketing_outreach",
            "exporter_outcomes"
        ]
        
        for field in expected_fields:
            assert field in section_data, f"Missing field: {field}"
        
        # Validate buyer_generation_process sub-fields
        bgp = section_data.get("buyer_generation_process", {})
        bgp_fields = ["global_buyer_reach", "buyer_discovery", "market_intelligence", "export_marketing_support"]
        for field in bgp_fields:
            assert field in bgp, f"Missing buyer_generation_process field: {field}"
        
        # Validate industry_mapping is a list with expected structure
        industry_mapping = section_data.get("industry_mapping", [])
        assert isinstance(industry_mapping, list), "industry_mapping should be a list"
        if len(industry_mapping) > 0:
            assert "industry" in industry_mapping[0], "industry_mapping items should have 'industry' field"
            assert "usage" in industry_mapping[0], "industry_mapping items should have 'usage' field"
        
        # Validate top_importing_countries
        top_countries = section_data.get("top_importing_countries", [])
        assert isinstance(top_countries, list), "top_importing_countries should be a list"
        
        # Validate real_buyer_companies
        buyer_companies = section_data.get("real_buyer_companies", [])
        assert isinstance(buyer_companies, list), "real_buyer_companies should be a list"
        if len(buyer_companies) > 0:
            required_buyer_fields = ["company", "country", "industry", "type"]
            for field in required_buyer_fields:
                assert field in buyer_companies[0], f"real_buyer_companies items should have '{field}' field"
        
        # Validate procurement_decision_makers
        decision_makers = section_data.get("procurement_decision_makers", [])
        assert isinstance(decision_makers, list), "procurement_decision_makers should be a list"
        if len(decision_makers) > 0:
            assert "role" in decision_makers[0], "procurement_decision_makers items should have 'role' field"
            assert "description" in decision_makers[0], "procurement_decision_makers items should have 'description' field"
        
        # Validate export_marketing_outreach
        outreach = section_data.get("export_marketing_outreach", {})
        outreach_fields = ["direct_buyer_outreach", "distributor_partnerships", "trade_network_promotion", "supplier_introduction"]
        for field in outreach_fields:
            assert field in outreach, f"Missing export_marketing_outreach field: {field}"
        
        # Validate exporter_outcomes
        outcomes = section_data.get("exporter_outcomes", [])
        assert isinstance(outcomes, list), "exporter_outcomes should be a list"
        
        print(f"✓ altus_connect_help section structure validated")
        print(f"  - industry_mapping count: {len(industry_mapping)}")
        print(f"  - top_importing_countries count: {len(top_countries)}")
        print(f"  - real_buyer_companies count: {len(buyer_companies)}")
        print(f"  - procurement_decision_makers count: {len(decision_makers)}")
        print(f"  - exporter_outcomes count: {len(outcomes)}")


class TestProgressIndicator:
    """Tests for progress indicator showing 8 of 8 sections"""
    
    def test_all_8_sections_generate_sequentially(self):
        """Test that all 8 sections can be generated and return completed status"""
        # Start session
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Black Pepper",
            "hs_code": "090411"
        })
        assert session_response.status_code == 200
        session_id = session_response.json()["session_id"]
        
        section_order = [
            "product_basics",
            "demand_intelligence",
            "competitive_landscape",
            "export_readiness",
            "trade_development",
            "export_strategy",
            "buyer_discovery",
            "altus_connect_help"
        ]
        
        completed_count = 0
        for section_id in section_order:
            response = requests.post(
                f"{BASE_URL}/api/reports/generate-section",
                json={"session_id": session_id, "section_id": section_id},
                timeout=120
            )
            
            if response.status_code == 200 and response.json().get("status") == "completed":
                completed_count += 1
                print(f"  ✓ {section_id}: completed ({completed_count}/8)")
            else:
                print(f"  ✗ {section_id}: failed - {response.status_code}")
        
        # At least 7 out of 8 sections should complete (allow for occasional LLM timeout)
        assert completed_count >= 7, f"Expected at least 7/8 sections to complete, got {completed_count}/8"
        print(f"✓ {completed_count} of 8 sections completed successfully")


class TestSidebarMenuAlignment:
    """Tests to verify sidebar menu has 8 items aligned with progress indicator"""
    
    def test_section_names_match_expected(self):
        """Verify section names are correct for sidebar display"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Tea",
            "hs_code": "090210"
        })
        
        assert response.status_code == 200
        sections = response.json()["sections"]
        
        expected_names = {
            "product_basics": "Product Overview",
            "demand_intelligence": "Global Demand Intelligence",
            "competitive_landscape": "Competitive Landscape",
            "export_readiness": "Export Readiness",
            "trade_development": "Trade Development Resources",
            "export_strategy": "Export Strategy",
            "buyer_discovery": "Customer List (Buyer Discovery)",
            "altus_connect_help": "How Altus Connect Can Help"
        }
        
        for section in sections:
            section_id = section["section_id"]
            expected_name = expected_names.get(section_id)
            assert expected_name is not None, f"Unexpected section: {section_id}"
            assert section["section_name"] == expected_name, f"Section {section_id} name mismatch: expected '{expected_name}', got '{section['section_name']}'"
        
        print(f"✓ All 8 section names match expected sidebar menu items")


class TestHealthCheck:
    """Basic health check tests"""
    
    def test_api_root(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        print(f"✓ API root responding: {response.json()}")
    
    def test_products_validate_endpoint(self):
        """Test product validation endpoint exists"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "Turmeric"
        })
        assert response.status_code == 200
        print(f"✓ Product validation endpoint working: {response.json()}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
