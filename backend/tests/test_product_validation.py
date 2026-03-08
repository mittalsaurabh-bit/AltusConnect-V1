"""
Test cases for Product Validation endpoint (/api/products/validate)
Tests both product name and HS code validation with valid and invalid inputs.
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestProductValidation:
    """Tests for /api/products/validate endpoint"""
    
    def test_valid_product_name_coffee(self):
        """Test validation with a valid product name 'coffee'"""
        response = requests.post(
            f"{BASE_URL}/api/products/validate",
            json={"input_text": "coffee"},
            timeout=60
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["is_valid"] is True, f"Expected is_valid=True, got {data}"
        assert data["product_name"] != "", "product_name should not be empty"
        assert data["hs_code"] != "", "hs_code should not be empty"
        assert data["description"] != "", "description should not be empty"
        assert data["error_message"] == "", f"error_message should be empty for valid input, got: {data['error_message']}"
        
        # Verify product_name contains 'coffee' (case insensitive)
        assert "coffee" in data["product_name"].lower(), f"product_name should contain 'coffee', got: {data['product_name']}"
        print(f"✓ Valid product 'coffee': {data['product_name']}, HS Code: {data['hs_code']}")

    def test_valid_hs_code_turmeric(self):
        """Test validation with a valid HS code '091030' (turmeric)"""
        response = requests.post(
            f"{BASE_URL}/api/products/validate",
            json={"input_text": "091030"},
            timeout=60
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["is_valid"] is True, f"Expected is_valid=True, got {data}"
        assert data["product_name"] != "", "product_name should not be empty"
        assert data["hs_code"] == "091030", f"hs_code should be '091030', got: {data['hs_code']}"
        assert data["description"] != "", "description should not be empty"
        
        # Verify turmeric is identified
        assert "turmeric" in data["product_name"].lower(), f"product_name should contain 'turmeric', got: {data['product_name']}"
        print(f"✓ Valid HS code '091030': {data['product_name']}, Description: {data['description'][:50]}...")

    def test_invalid_gibberish_input(self):
        """Test validation with gibberish input 'asdfgh' - should be rejected"""
        response = requests.post(
            f"{BASE_URL}/api/products/validate",
            json={"input_text": "asdfgh"},
            timeout=60
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["is_valid"] is False, f"Expected is_valid=False for gibberish, got {data}"
        assert data["product_name"] == "", f"product_name should be empty for invalid input, got: {data['product_name']}"
        assert data["hs_code"] == "", f"hs_code should be empty for invalid input, got: {data['hs_code']}"
        assert data["error_message"] != "", "error_message should not be empty for invalid input"
        print(f"✓ Invalid input 'asdfgh' rejected: {data['error_message']}")

    def test_invalid_random_characters(self):
        """Test validation with random characters 'xyz123abc'"""
        response = requests.post(
            f"{BASE_URL}/api/products/validate",
            json={"input_text": "xyz123abc"},
            timeout=60
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["is_valid"] is False, f"Expected is_valid=False for random chars, got {data}"
        assert data["error_message"] != "", "error_message should not be empty"
        print(f"✓ Invalid input 'xyz123abc' rejected: {data['error_message']}")

    def test_valid_product_turmeric_name(self):
        """Test validation with product name 'Turmeric'"""
        response = requests.post(
            f"{BASE_URL}/api/products/validate",
            json={"input_text": "Turmeric"},
            timeout=60
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["is_valid"] is True, f"Expected is_valid=True, got {data}"
        assert "turmeric" in data["product_name"].lower(), f"product_name should contain 'turmeric', got: {data['product_name']}"
        print(f"✓ Valid product 'Turmeric': HS Code {data['hs_code']}")

    def test_valid_hs_code_coffee(self):
        """Test validation with coffee HS code '090111'"""
        response = requests.post(
            f"{BASE_URL}/api/products/validate",
            json={"input_text": "090111"},
            timeout=60
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data["is_valid"] is True, f"Expected is_valid=True, got {data}"
        assert data["hs_code"] == "090111", f"hs_code should be '090111', got: {data['hs_code']}"
        assert "coffee" in data["product_name"].lower() or "coffee" in data["description"].lower(), \
            f"Should identify as coffee product, got: {data}"
        print(f"✓ Valid HS code '090111': {data['product_name']}")

    def test_input_too_short(self):
        """Test validation with input less than 2 characters - returns 422 from Pydantic validation"""
        response = requests.post(
            f"{BASE_URL}/api/products/validate",
            json={"input_text": "a"},
            timeout=60
        )
        
        # Backend uses Pydantic validation which returns 422 for invalid input length
        assert response.status_code == 422, f"Expected 422 (Pydantic validation error), got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "detail" in data, "Should have validation error detail"
        assert any("string_too_short" in str(err) or "min_length" in str(err) for err in data.get("detail", [])), \
            f"Should indicate string too short error, got: {data}"
        print(f"✓ Short input 'a' rejected with 422 validation error")

    def test_response_structure(self):
        """Test that response has correct structure"""
        response = requests.post(
            f"{BASE_URL}/api/products/validate",
            json={"input_text": "rice"},
            timeout=60
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Check all required fields exist
        required_fields = ["is_valid", "product_name", "hs_code", "description", "error_message"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        
        # Check field types
        assert isinstance(data["is_valid"], bool), "is_valid should be boolean"
        assert isinstance(data["product_name"], str), "product_name should be string"
        assert isinstance(data["hs_code"], str), "hs_code should be string"
        assert isinstance(data["description"], str), "description should be string"
        assert isinstance(data["error_message"], str), "error_message should be string"
        
        print(f"✓ Response structure valid for 'rice': all 5 fields present with correct types")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
