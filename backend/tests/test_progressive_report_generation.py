"""
Tests for Progressive Report Generation API
Tests POST /api/reports/start-session and POST /api/reports/generate-section endpoints
Tests section-by-section generation with proper order verification
"""

import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Section order as defined in the backend
EXPECTED_SECTION_ORDER = [
    {"id": "product_basics", "name": "Product Overview", "order": 1},
    {"id": "trade_data", "name": "Trade Intelligence", "order": 2},
    {"id": "market_analysis", "name": "Market Analysis", "order": 3},
    {"id": "demand_intelligence", "name": "Global Demand Intelligence", "order": 4},
    {"id": "competitive_landscape", "name": "Competitive Landscape", "order": 5},
    {"id": "export_opportunities", "name": "Export Opportunities", "order": 6},
    {"id": "certifications", "name": "Certifications & Compliance", "order": 7},
    {"id": "trade_shows", "name": "Key Trade Shows", "order": 8},
]


class TestProgressiveReportGeneration:
    """Tests for the progressive report generation feature"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.api_client = requests.Session()
        self.api_client.headers.update({"Content-Type": "application/json"})
    
    def test_api_health_check(self):
        """Test that the API is accessible"""
        response = self.api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print("✓ API health check passed")
    
    def test_start_session_endpoint(self):
        """Test POST /api/reports/start-session creates a new session"""
        response = self.api_client.post(
            f"{BASE_URL}/api/reports/start-session",
            json={"product_name": "Coffee"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify session response structure
        assert "session_id" in data, "Missing session_id in response"
        assert "product_name" in data, "Missing product_name in response"
        assert "sections" in data, "Missing sections in response"
        assert "created_at" in data, "Missing created_at in response"
        
        # Verify product name is correct
        assert data["product_name"] == "Coffee", f"Expected 'Coffee', got {data['product_name']}"
        
        # Verify all 8 sections are initialized
        assert len(data["sections"]) == 8, f"Expected 8 sections, got {len(data['sections'])}"
        
        # Verify all sections start in 'pending' status
        for section in data["sections"]:
            assert section["status"] == "pending", f"Section {section['section_id']} should be 'pending'"
            assert section["section_id"] in [s["id"] for s in EXPECTED_SECTION_ORDER], f"Unexpected section: {section['section_id']}"
        
        print(f"✓ Start session created with session_id: {data['session_id']}")
        print(f"✓ All 8 sections initialized in pending status")
    
    def test_start_session_different_products(self):
        """Test session creation for different products (Coffee, Rice, Turmeric)"""
        products = ["Coffee", "Rice", "Turmeric"]
        
        for product in products:
            response = self.api_client.post(
                f"{BASE_URL}/api/reports/start-session",
                json={"product_name": product}
            )
            assert response.status_code == 200, f"Failed for product {product}: {response.text}"
            
            data = response.json()
            assert data["product_name"] == product
            assert len(data["sections"]) == 8
            print(f"✓ Session created for {product}")
    
    def test_generate_first_section_product_basics(self):
        """Test generating the first section (product_basics) for Coffee"""
        # Start a session
        session_response = self.api_client.post(
            f"{BASE_URL}/api/reports/start-session",
            json={"product_name": "Coffee"}
        )
        assert session_response.status_code == 200
        session_id = session_response.json()["session_id"]
        
        # Generate product_basics section
        section_response = self.api_client.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={
                "session_id": session_id,
                "section_id": "product_basics"
            }
        )
        assert section_response.status_code == 200, f"Failed: {section_response.text}"
        
        data = section_response.json()
        
        # Verify response structure
        assert data["session_id"] == session_id
        assert data["section_id"] == "product_basics"
        assert data["section_name"] == "Product Overview"
        assert data["status"] == "completed", f"Expected 'completed', got {data['status']}"
        assert "data" in data
        assert data["data"] is not None
        
        # Verify product_basics data contains expected fields
        section_data = data["data"]
        assert "executive_summary" in section_data
        assert "product_description" in section_data
        assert "hs_code_primary" in section_data
        assert "variants" in section_data
        
        # Verify data is Coffee-specific
        assert "coffee" in section_data.get("product_description", "").lower() or \
               "coffee" in section_data.get("executive_summary", "").lower(), \
               "Product description should mention coffee"
        
        print(f"✓ product_basics section generated successfully")
        print(f"  HS Code: {section_data.get('hs_code_primary', 'N/A')}")
        print(f"  Variants: {len(section_data.get('variants', []))}")
    
    def test_generate_trade_data_section_with_product_specific_data(self):
        """Test that trade_data section returns Coffee-specific exporters (Brazil/Vietnam/Colombia)"""
        # Start a session
        session_response = self.api_client.post(
            f"{BASE_URL}/api/reports/start-session",
            json={"product_name": "Coffee"}
        )
        assert session_response.status_code == 200
        session_id = session_response.json()["session_id"]
        
        # Generate product_basics first (required for subsequent sections)
        self.api_client.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={"session_id": session_id, "section_id": "product_basics"}
        )
        
        # Generate trade_data section
        section_response = self.api_client.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={
                "session_id": session_id,
                "section_id": "trade_data"
            }
        )
        assert section_response.status_code == 200
        
        data = section_response.json()
        assert data["status"] == "completed"
        
        section_data = data["data"]
        
        # Verify trade data structure
        assert "top_importing_countries" in section_data
        assert "top_exporting_countries" in section_data
        assert "buyer_industries" in section_data
        
        # Verify exporters list
        exporters = section_data["top_exporting_countries"]
        assert len(exporters) >= 3, "Should have at least 3 exporters"
        exporter_countries = [e["country"] for e in exporters]
        
        # Coffee's top exporters should include Brazil/Vietnam/Colombia
        coffee_exporters = ["Brazil", "Vietnam", "Colombia"]
        matched_exporters = [e for e in coffee_exporters if e in exporter_countries]
        
        print(f"✓ trade_data section generated")
        print(f"  Top Exporters: {exporter_countries}")
        print(f"  Coffee-specific exporters found: {matched_exporters}")
        
        # At least 1 should match (LLM generated)
        assert len(matched_exporters) >= 1, f"Expected at least 1 coffee exporter from {coffee_exporters}, got {exporter_countries}"
    
    def test_session_status_endpoint(self):
        """Test GET /api/reports/session/{session_id} returns section statuses"""
        # Start a session
        session_response = self.api_client.post(
            f"{BASE_URL}/api/reports/start-session",
            json={"product_name": "Coffee"}
        )
        session_id = session_response.json()["session_id"]
        
        # Get session status
        status_response = self.api_client.get(
            f"{BASE_URL}/api/reports/session/{session_id}"
        )
        assert status_response.status_code == 200
        
        data = status_response.json()
        assert data["session_id"] == session_id
        assert len(data["sections"]) == 8
        
        print(f"✓ Session status retrieved successfully")
    
    def test_invalid_session_id(self):
        """Test error handling for invalid session ID"""
        response = self.api_client.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={
                "session_id": "invalid-session-id-12345",
                "section_id": "product_basics"
            }
        )
        assert response.status_code == 404, f"Expected 404 for invalid session, got {response.status_code}"
        print("✓ Invalid session ID returns 404")
    
    def test_invalid_section_id(self):
        """Test error handling for invalid section ID"""
        # Start a valid session
        session_response = self.api_client.post(
            f"{BASE_URL}/api/reports/start-session",
            json={"product_name": "Coffee"}
        )
        session_id = session_response.json()["session_id"]
        
        # Try invalid section
        response = self.api_client.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={
                "session_id": session_id,
                "section_id": "invalid_section_xyz"
            }
        )
        assert response.status_code == 404, f"Expected 404 for invalid section, got {response.status_code}"
        print("✓ Invalid section ID returns 404")


class TestFullProgressiveGeneration:
    """Test complete progressive generation flow with all 8 sections"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.api_client = requests.Session()
        self.api_client.headers.update({"Content-Type": "application/json"})
    
    def test_full_progressive_generation_for_coffee(self):
        """Test generating all 8 sections in order for Coffee product"""
        # Start session
        print("\n=== Starting full progressive generation for Coffee ===")
        session_response = self.api_client.post(
            f"{BASE_URL}/api/reports/start-session",
            json={"product_name": "Coffee"}
        )
        assert session_response.status_code == 200
        session_id = session_response.json()["session_id"]
        print(f"✓ Session started: {session_id}")
        
        completed_sections = []
        section_data = {}
        
        # Generate each section in order
        for section_info in EXPECTED_SECTION_ORDER:
            section_id = section_info["id"]
            section_name = section_info["name"]
            
            print(f"\n  Generating section {section_info['order']}/8: {section_name}...")
            
            response = self.api_client.post(
                f"{BASE_URL}/api/reports/generate-section",
                json={
                    "session_id": session_id,
                    "section_id": section_id
                }
            )
            
            # Check response
            if response.status_code == 200:
                data = response.json()
                if data["status"] == "completed":
                    completed_sections.append(section_id)
                    section_data[section_id] = data["data"]
                    print(f"  ✓ {section_name} completed")
                elif data["status"] == "failed":
                    print(f"  ✗ {section_name} failed: {data.get('error', 'Unknown error')}")
            else:
                print(f"  ✗ {section_name} request failed: {response.status_code}")
        
        # Verify results
        completed_count = len(completed_sections)
        print(f"\n=== Results ===")
        print(f"Completed: {completed_count}/8 sections")
        print(f"Sections completed: {completed_sections}")
        
        # At least 6 sections should complete (allowing for some LLM failures)
        assert completed_count >= 6, f"Expected at least 6 sections to complete, got {completed_count}"
        
        # product_basics and trade_data are critical
        assert "product_basics" in completed_sections, "product_basics must complete"
        assert "trade_data" in completed_sections, "trade_data must complete"
        
        # Verify progress can be tracked
        progress = f"{completed_count} of 8 sections completed"
        print(f"Progress counter: {progress}")


class TestProductSpecificProgressiveData:
    """Test that progressive generation returns product-specific data"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test fixtures"""
        self.api_client = requests.Session()
        self.api_client.headers.update({"Content-Type": "application/json"})
    
    def test_rice_trade_data_has_correct_exporters(self):
        """Test Rice trade data shows India/Thailand/Vietnam as exporters"""
        # Start session for Rice
        session_response = self.api_client.post(
            f"{BASE_URL}/api/reports/start-session",
            json={"product_name": "Rice"}
        )
        assert session_response.status_code == 200
        session_id = session_response.json()["session_id"]
        
        # Generate product_basics first
        self.api_client.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={"session_id": session_id, "section_id": "product_basics"}
        )
        
        # Generate trade_data
        trade_response = self.api_client.post(
            f"{BASE_URL}/api/reports/generate-section",
            json={"session_id": session_id, "section_id": "trade_data"}
        )
        
        assert trade_response.status_code == 200
        data = trade_response.json()
        
        if data["status"] == "completed":
            exporters = [e["country"] for e in data["data"]["top_exporting_countries"]]
            rice_exporters = ["India", "Thailand", "Vietnam", "Pakistan"]
            matched = [e for e in rice_exporters if e in exporters]
            
            print(f"✓ Rice exporters: {exporters}")
            print(f"  Matched expected: {matched}")
            
            # At least one should match
            assert len(matched) >= 1, f"Rice should have exporters from {rice_exporters}"
        else:
            print(f"  Section failed: {data.get('error')}")
            pytest.skip("LLM call failed - skipping product validation")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
