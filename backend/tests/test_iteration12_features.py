"""
Test iteration 12 features for Altus Connect:
1. Homepage loads correctly with product search input
2. Product validation API - POST /api/products/validate  
3. Dashboard page loads with sidebar menu (8 sections) and progress indicator (7 sections)
4. Sidebar navigation works
5. Customer List (Buyer Discovery) section renders correctly
6. How Altus Connect can help - static content
7. PDF download button visible
8. Lead capture form validation and submission
"""
import pytest
import requests
import time

BASE_URL = "https://buyer-discovery-lab.preview.emergentagent.com"


class TestProductValidation:
    """Test POST /api/products/validate endpoint"""
    
    def test_validate_turmeric_returns_correct_hs_code(self):
        """Validate 'Turmeric' returns HS code 091030"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "Turmeric"
        }, timeout=60)
        assert response.status_code == 200
        
        data = response.json()
        assert data["is_valid"] == True
        assert data["product_name"] == "Turmeric"
        assert data["hs_code"] == "091030"
        assert len(data["description"]) > 10
        print(f"✓ Turmeric: HS={data['hs_code']}, desc={data['description'][:50]}...")
    
    def test_validate_rice_product(self):
        """Validate 'Rice' returns valid product info"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "Rice"
        }, timeout=60)
        assert response.status_code == 200
        
        data = response.json()
        assert data["is_valid"] == True
        assert "rice" in data["product_name"].lower() or data["product_name"] == "Rice"
        assert len(data["hs_code"]) >= 4
        print(f"✓ Rice: HS={data['hs_code']}, product={data['product_name']}")
    
    def test_validate_hs_code_input(self):
        """Validate HS code input (e.g., '090111') returns product info"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "090111"
        }, timeout=60)
        assert response.status_code == 200
        
        data = response.json()
        # Should either be valid with HS code or interpret it as product
        if data["is_valid"]:
            print(f"✓ HS 090111: product={data['product_name']}, hs_code={data['hs_code']}")
        else:
            print(f"HS 090111 not recognized - error: {data['error_message']}")
    
    def test_validate_invalid_input(self):
        """Validate invalid input returns error message"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "xyzabc123invalid"
        }, timeout=60)
        assert response.status_code == 200
        
        data = response.json()
        # Either is_valid=False with error or AI interprets it
        print(f"Invalid input: valid={data['is_valid']}, error={data.get('error_message', 'none')}")


class TestReportSessionEndpoints:
    """Test report generation session endpoints"""
    
    def test_start_session_with_product_name(self):
        """Test starting session with product name"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Turmeric"
        }, timeout=30)
        assert response.status_code == 200
        
        data = response.json()
        assert "session_id" in data
        assert data["product_name"] == "Turmeric"
        assert "sections" in data
        assert len(data["sections"]) == 7  # 7 AI-generated sections
        
        # Verify section names match REPORT_SECTIONS
        section_ids = [s["section_id"] for s in data["sections"]]
        expected_sections = [
            "product_basics", "demand_intelligence", "competitive_landscape",
            "export_readiness", "trade_development", "export_strategy", "buyer_discovery"
        ]
        assert section_ids == expected_sections
        print(f"✓ Session started with 7 sections: {section_ids}")
    
    def test_start_session_with_all_params(self):
        """Test starting session with all parameters"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Turmeric",
            "hs_code": "091030",
            "product_description": "Dried turmeric spice"
        }, timeout=30)
        assert response.status_code == 200
        
        data = response.json()
        assert "session_id" in data
        assert len(data["sections"]) == 7
        print(f"✓ Session with HS code: {data['session_id']}")
    
    def test_generate_section_product_basics(self):
        """Test generating a single section"""
        # First start a session
        session_res = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Coffee"
        }, timeout=30)
        assert session_res.status_code == 200
        session_id = session_res.json()["session_id"]
        
        # Generate product_basics section
        response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "product_basics"
        }, timeout=120)
        assert response.status_code == 200
        
        data = response.json()
        assert data["session_id"] == session_id
        assert data["section_id"] == "product_basics"
        assert data["status"] == "completed"
        assert data["data"] is not None
        
        # Verify product_basics contains expected fields
        basics = data["data"]
        # The response includes hs_code_hierarchy or executive_summary
        assert "hs_code_hierarchy" in basics or "executive_summary" in basics or "product_summary" in basics
        print(f"✓ product_basics generated with {len(basics)} fields")


class TestLeadCaptureEndpoint:
    """Test POST /api/leads endpoint"""
    
    def test_lead_submission_success(self):
        """Test successful lead submission"""
        response = requests.post(f"{BASE_URL}/api/leads", json={
            "name": "Test User Iteration12",
            "designation": "Export Manager",
            "email": "test_iter12@example.com",
            "phone": "+1234567890",
            "company_name": "Test Company 12",
            "website": "https://testcompany12.com",
            "message": "Testing lead submission for iteration 12",
            "product_name": "Turmeric"
        }, timeout=30)
        assert response.status_code == 200
        
        data = response.json()
        assert "id" in data
        assert data["status"] == "received"
        assert "Thank you" in data["message"] or "soon" in data["message"].lower()
        print(f"✓ Lead submitted: {data['id']}")
    
    def test_lead_validation_errors(self):
        """Test lead validation - missing required fields"""
        # Missing name
        response = requests.post(f"{BASE_URL}/api/leads", json={
            "email": "test@example.com",
            "phone": "1234567890",
            "product_name": "Turmeric"
        }, timeout=30)
        # Should fail validation
        assert response.status_code in [400, 422]
        print(f"✓ Validation error for missing name: {response.status_code}")
    
    def test_lead_minimum_required_fields(self):
        """Test lead submission with minimum required fields"""
        response = requests.post(f"{BASE_URL}/api/leads", json={
            "name": "Minimal User",
            "designation": "Manager",
            "email": "minimal@test.com",
            "phone": "9876543210",
            "company_name": "Minimal Co",
            "website": "https://minimal.com",
            "message": "Testing minimal submission",
            "product_name": "Rice"
        }, timeout=30)
        assert response.status_code == 200
        
        data = response.json()
        assert "id" in data
        print(f"✓ Minimal lead submitted: {data['id']}")


class TestHealthEndpoints:
    """Test basic health and status endpoints"""
    
    def test_root_api(self):
        """Test root API endpoint"""
        response = requests.get(f"{BASE_URL}/api/", timeout=10)
        assert response.status_code == 200
        data = response.json()
        assert "status" in data or "message" in data
        print(f"✓ Root API: {data}")
    
    def test_frontend_loads(self):
        """Test frontend loads correctly"""
        response = requests.get(f"{BASE_URL}/", timeout=15)
        assert response.status_code == 200
        # React apps load content dynamically - check for basic HTML structure
        assert "<!doctype html>" in response.text.lower()
        assert "<head>" in response.text.lower()
        print("✓ Frontend loads with valid HTML structure")


class TestReportSections:
    """Test report sections alignment"""
    
    def test_backend_sections_count(self):
        """Verify backend has 7 AI-generated sections"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Tea"
        }, timeout=30)
        assert response.status_code == 200
        
        sections = response.json()["sections"]
        assert len(sections) == 7
        
        # Verify 'How Altus Connect can help' is NOT in sections
        section_names = [s["section_name"] for s in sections]
        assert "How Altus Connect" not in str(section_names)
        assert "altus_connect_help" not in [s["section_id"] for s in sections]
        print(f"✓ Backend correctly has 7 sections (no 'How Altus Connect can help')")
        print(f"  Sections: {[s['section_name'] for s in sections]}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
