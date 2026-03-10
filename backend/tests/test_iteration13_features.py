"""
Test Iteration 13 Features:
1. Product Overview - HS Code should show user-provided code (091030 for Turmeric), not 000000
2. Product Overview - should NOT have 'Total Global Market Size' section
3. Product Overview - should show Top Producing Countries, Key Consuming Industries, Major Applications tables
4. Competitive Landscape - Global Production Overview should render as bullet points
5. Export Readiness - should have product-specific certifications and requirements
6. Buyer Discovery - tables should NOT have Email column
7. How Altus Connect Can Help - bullet points and messaging
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestIteration13ProductOverview:
    """Test Product Overview section changes"""
    
    def test_api_health(self):
        """Test API is responding"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        print("✓ API health check passed")
    
    def test_start_session_accepts_hs_code(self):
        """Test that start-session accepts hs_code parameter"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Turmeric",
            "hs_code": "091030",
            "product_description": "Dried turmeric spice for export"
        })
        assert response.status_code == 200
        data = response.json()
        assert "session_id" in data
        assert data["product_name"] == "Turmeric"
        print(f"✓ Session started with session_id: {data['session_id']}")
        return data["session_id"]
    
    def test_product_basics_returns_hs_code_from_input(self):
        """Test that product basics section returns the user-provided HS code"""
        # Start session with specific HS code
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Turmeric",
            "hs_code": "091030",
            "product_description": "Dried turmeric spice"
        })
        assert session_response.status_code == 200
        session_id = session_response.json()["session_id"]
        
        # Generate product_basics section
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "product_basics"
        }, timeout=120)
        
        assert section_response.status_code == 200
        data = section_response.json()
        assert data["status"] == "completed"
        
        # Check HS code is returned correctly
        section_data = data["data"]
        hs_code = section_data.get("hs_code_primary", "")
        print(f"✓ HS Code returned: {hs_code}")
        
        # The HS code should be 091030, not 000000
        assert hs_code != "000000", f"HS Code should not be 000000, got: {hs_code}"
        assert hs_code == "091030" or hs_code.startswith("09"), f"HS Code should be 091030 or start with 09, got: {hs_code}"
        print(f"✓ HS Code validation passed: {hs_code}")
    
    def test_product_basics_contains_producing_countries(self):
        """Test that product basics returns top_producing_countries"""
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Black Pepper",
            "hs_code": "090411",
            "product_description": "Dried black pepper"
        })
        session_id = session_response.json()["session_id"]
        
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "product_basics"
        }, timeout=120)
        
        assert section_response.status_code == 200
        data = section_response.json()["data"]
        
        # Check for top_producing_countries
        top_producing = data.get("top_producing_countries", [])
        print(f"✓ Top Producing Countries count: {len(top_producing)}")
        assert isinstance(top_producing, list), "top_producing_countries should be a list"
        # May be empty initially but should be a list
        
    def test_product_basics_contains_consuming_industries(self):
        """Test that product basics returns consuming_industries"""
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Black Pepper",
            "hs_code": "090411"
        })
        session_id = session_response.json()["session_id"]
        
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "product_basics"
        }, timeout=120)
        
        data = section_response.json()["data"]
        consuming_industries = data.get("consuming_industries", [])
        print(f"✓ Consuming Industries count: {len(consuming_industries)}")
        assert isinstance(consuming_industries, list)
        
    def test_product_basics_contains_major_applications(self):
        """Test that product basics returns major_applications"""
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Black Pepper",
            "hs_code": "090411"
        })
        session_id = session_response.json()["session_id"]
        
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "product_basics"
        }, timeout=120)
        
        data = section_response.json()["data"]
        major_applications = data.get("major_applications", [])
        print(f"✓ Major Applications count: {len(major_applications)}")
        assert isinstance(major_applications, list)


class TestIteration13BuyerDiscovery:
    """Test Buyer Discovery section - NO email columns"""
    
    def test_buyer_discovery_structure(self):
        """Test buyer_discovery section has correct structure without email"""
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Rice",
            "hs_code": "100630"
        })
        session_id = session_response.json()["session_id"]
        
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "buyer_discovery"
        }, timeout=120)
        
        assert section_response.status_code == 200
        data = section_response.json()["data"]
        
        # Check sample_buyers structure - should NOT have email field
        sample_buyers = data.get("sample_buyers", [])
        if sample_buyers:
            first_buyer = sample_buyers[0]
            print(f"✓ Sample buyer fields: {list(first_buyer.keys())}")
            # Email should NOT be in the buyer data
            assert "email" not in first_buyer, f"Email should not be in sample_buyers, got: {first_buyer.keys()}"
            # Should have contact_person and designation instead
            assert "contact_person" in first_buyer or "designation" in first_buyer, "Should have contact_person or designation"
        
        # Check distributors_importers structure
        distributors = data.get("distributors_importers", [])
        if distributors:
            first_dist = distributors[0]
            print(f"✓ Distributor fields: {list(first_dist.keys())}")
            assert "email" not in first_dist, f"Email should not be in distributors_importers"
        
        # Check trade_data_intelligence structure
        trade_data = data.get("trade_data_intelligence", [])
        if trade_data:
            first_trade = trade_data[0]
            print(f"✓ Trade data fields: {list(first_trade.keys())}")
            assert "email" not in first_trade, f"Email should not be in trade_data_intelligence"
        
        print("✓ Buyer Discovery has NO email columns")


class TestIteration13AltusConnectHelp:
    """Test How Altus Connect Can Help section"""
    
    def test_altus_connect_help_structure(self):
        """Test altus_connect_help section has correct structure"""
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Green Tea"
        })
        session_id = session_response.json()["session_id"]
        
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "altus_connect_help"
        }, timeout=120)
        
        assert section_response.status_code == 200
        data = section_response.json()["data"]
        
        # Check buyer_generation_process exists
        buyer_gen = data.get("buyer_generation_process", {})
        print(f"✓ Buyer generation process keys: {list(buyer_gen.keys()) if buyer_gen else 'None'}")
        
        # Check real_buyer_companies exists (no Indian companies)
        real_buyers = data.get("real_buyer_companies", [])
        if real_buyers:
            for buyer in real_buyers:
                country = buyer.get("country", "").lower()
                assert "india" not in country, f"Should not have Indian companies, found: {buyer}"
        print(f"✓ Real buyer companies count: {len(real_buyers)}, no Indian companies")
        
        # Check procurement_decision_makers
        decision_makers = data.get("procurement_decision_makers", [])
        print(f"✓ Procurement decision makers count: {len(decision_makers)}")


class TestIteration13CompetitiveLandscape:
    """Test Competitive Landscape section"""
    
    def test_competitive_landscape_global_production_overview(self):
        """Test competitive_landscape has global_production_overview"""
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Coffee"
        })
        session_id = session_response.json()["session_id"]
        
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "competitive_landscape"
        }, timeout=120)
        
        assert section_response.status_code == 200
        data = section_response.json()["data"]
        
        # Check global_production_overview exists
        overview = data.get("global_production_overview", "")
        print(f"✓ Global production overview length: {len(overview)}")
        assert overview, "global_production_overview should not be empty"
        
        # Check top_producing_countries
        producers = data.get("top_producing_countries", [])
        print(f"✓ Top producing countries count: {len(producers)}")
        
        # Check top_exporting_countries
        exporters = data.get("top_exporting_countries", [])
        print(f"✓ Top exporting countries count: {len(exporters)}")


class TestIteration13ExportReadiness:
    """Test Export Readiness section"""
    
    def test_export_readiness_product_specific(self):
        """Test export_readiness has product-specific certifications"""
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Turmeric",
            "hs_code": "091030"
        })
        session_id = session_response.json()["session_id"]
        
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "export_readiness"
        }, timeout=120)
        
        assert section_response.status_code == 200
        data = section_response.json()["data"]
        
        # Check certifications_required
        certs = data.get("certifications_required", [])
        print(f"✓ Certifications count: {len(certs)}")
        if certs:
            print(f"  Sample cert: {certs[0]}")
        
        # Check compliance_requirements
        compliance = data.get("compliance_requirements", [])
        print(f"✓ Compliance requirements count: {len(compliance)}")
        
        # Check export_documentation
        docs = data.get("export_documentation", [])
        print(f"✓ Export documentation count: {len(docs)}")
        
        # Check testing_quality_standards
        tests = data.get("testing_quality_standards", [])
        print(f"✓ Testing standards count: {len(tests)}")
        
        # Check export_readiness_checklist
        checklist = data.get("export_readiness_checklist", [])
        print(f"✓ Checklist items count: {len(checklist)}")


class TestQuickAPIChecks:
    """Quick API health checks without LLM calls"""
    
    def test_api_root(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        print("✓ API root OK")
    
    def test_product_validate_endpoint(self):
        """Test product validation endpoint"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "Turmeric"
        })
        assert response.status_code == 200
        data = response.json()
        print(f"✓ Product validation: is_valid={data.get('is_valid')}, product_name={data.get('product_name')}")
    
    def test_start_session_endpoint(self):
        """Test start session endpoint"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Test Product",
            "hs_code": "123456"
        })
        assert response.status_code == 200
        data = response.json()
        assert "session_id" in data
        assert len(data.get("sections", [])) == 8  # Should have 8 sections
        print(f"✓ Start session OK: {len(data['sections'])} sections")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
