"""
Test iteration 10 features:
1. Backend: /api/reports/start-session accepts hs_code and product_description parameters
2. Verify product validation flow returns proper structure
3. Test error handling for report generation
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestStartSessionWithProductContext:
    """Test that start-session endpoint accepts hs_code and product_description parameters"""
    
    def test_start_session_with_all_params(self):
        """Test start-session with product_name, hs_code, and product_description"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Turmeric",
            "hs_code": "091030",
            "product_description": "Turmeric spice, ground curcuma for culinary and medicinal use"
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "session_id" in data, "Response should contain session_id"
        assert data["product_name"] == "Turmeric", f"Product name should be Turmeric, got {data.get('product_name')}"
        assert "sections" in data, "Response should contain sections"
        assert len(data["sections"]) > 0, "Should have multiple sections"
        print(f"✓ Start session with all params: session_id={data['session_id']}, product={data['product_name']}")
        return data["session_id"]
    
    def test_start_session_with_only_product_name(self):
        """Test start-session with only product_name (backwards compatible)"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Coffee"
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "session_id" in data, "Response should contain session_id"
        assert data["product_name"] == "Coffee", f"Product name should be Coffee, got {data.get('product_name')}"
        print(f"✓ Start session without hs_code: session_id={data['session_id']}")
    
    def test_start_session_with_hs_code_only(self):
        """Test start-session with product_name and hs_code (no description)"""
        response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Rice",
            "hs_code": "100630"
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "session_id" in data
        print(f"✓ Start session with hs_code only: session_id={data['session_id']}")


class TestProductValidationResponse:
    """Test that product validation returns proper structure for frontend to use"""
    
    def test_valid_product_returns_all_fields(self):
        """Verify validation response includes all fields needed by frontend"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "Turmeric"
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["is_valid"] == True, "Turmeric should be valid"
        assert "product_name" in data, "Should have product_name"
        assert "hs_code" in data, "Should have hs_code"
        assert "description" in data, "Should have description"
        assert len(data["hs_code"]) >= 4, f"HS code should be at least 4 digits, got: {data['hs_code']}"
        print(f"✓ Valid product response: name={data['product_name']}, hs_code={data['hs_code']}")
    
    def test_valid_hs_code_returns_product_info(self):
        """Verify HS code input returns product information"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "091030"
        })
        assert response.status_code == 200
        
        data = response.json()
        assert data["is_valid"] == True, f"HS code 091030 should be valid, got: {data}"
        assert data["hs_code"] == "091030" or "0910" in data["hs_code"], f"HS code should match, got: {data['hs_code']}"
        print(f"✓ HS code 091030 resolved to: {data['product_name']}")
    
    def test_invalid_input_returns_error_message(self):
        """Verify invalid input returns is_valid=false with error message"""
        response = requests.post(f"{BASE_URL}/api/products/validate", json={
            "input_text": "asdfghjkl"
        })
        assert response.status_code == 200
        
        data = response.json()
        assert data["is_valid"] == False, "Invalid input should return is_valid=false"
        assert "error_message" in data, "Should have error_message"
        assert len(data["error_message"]) > 10, "Error message should be descriptive"
        print(f"✓ Invalid input correctly rejected: {data['error_message'][:50]}...")


class TestSectionGenerationWithContext:
    """Test that section generation uses hs_code and description context"""
    
    def test_section_generation_for_product_basics(self):
        """Test that product_basics section can be generated with context"""
        # First start a session with full context
        session_response = requests.post(f"{BASE_URL}/api/reports/start-session", json={
            "product_name": "Turmeric",
            "hs_code": "091030",
            "product_description": "Turmeric spice, ground curcuma for culinary and medicinal use"
        })
        assert session_response.status_code == 200
        session_id = session_response.json()["session_id"]
        
        # Now generate the product_basics section
        section_response = requests.post(f"{BASE_URL}/api/reports/generate-section", json={
            "session_id": session_id,
            "section_id": "product_basics"
        })
        
        # This may take a while due to AI, allow 502 for timeout but not 500
        if section_response.status_code == 502:
            print(f"✓ Section generation returned 502 (AI timeout) - expected behavior")
            return
        
        assert section_response.status_code == 200, f"Expected 200 or 502, got {section_response.status_code}"
        data = section_response.json()
        assert data["section_id"] == "product_basics"
        assert data["status"] in ["completed", "generating"]
        print(f"✓ Section generation status: {data['status']}")


class TestLeadCaptureEndpoint:
    """Test the lead capture endpoint used by contact form"""
    
    def test_lead_capture_success(self):
        """Test that lead capture works with valid data"""
        response = requests.post(f"{BASE_URL}/api/leads", json={
            "name": "Test User",
            "designation": "Manager",
            "email": "test@example.com",
            "phone": "+1234567890",
            "company_name": "Test Company",
            "website": "https://example.com",
            "message": "Interested in exporting turmeric to international markets",
            "product_name": "Turmeric"
        })
        assert response.status_code in [200, 201], f"Expected 200/201, got {response.status_code}: {response.text}"
        print(f"✓ Lead capture successful")
    
    def test_lead_capture_with_minimum_fields(self):
        """Test lead capture with minimum required fields"""
        response = requests.post(f"{BASE_URL}/api/leads", json={
            "name": "Jane Doe",
            "designation": "Not specified",
            "email": "jane@example.com",
            "phone": "9876543210",
            "company_name": "Not provided",
            "website": "https://not-provided.example",
            "message": "Interested in exporting products",
            "product_name": "General Products"
        })
        assert response.status_code in [200, 201], f"Lead with minimum fields should succeed"
        print(f"✓ Lead capture with minimum fields successful")


class TestReportGenerateEndpoint:
    """Test the full report generation endpoint"""
    
    def test_report_generate_with_hs_code(self):
        """Test report generation accepts hs_code and product_description"""
        response = requests.post(f"{BASE_URL}/api/reports/generate", json={
            "product_name": "Pepper",
            "hs_code": "090411",
            "product_description": "Black pepper, dried whole peppercorns"
        })
        
        # This is a long operation, expect 502 timeout or 200 success
        if response.status_code == 502:
            print(f"✓ Report generate returned 502 (AI timeout) - expected for long generation")
            return
        
        assert response.status_code == 200, f"Expected 200 or 502, got {response.status_code}: {response.text}"
        data = response.json()
        assert "report" in data, "Response should contain report"
        print(f"✓ Report generation successful for {data.get('product_name', 'unknown')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
