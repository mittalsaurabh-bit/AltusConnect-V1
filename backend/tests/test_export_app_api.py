import os
import uuid
import requests
import pytest
from dotenv import load_dotenv

# Load public backend URL from frontend env (required by test guidelines)
load_dotenv("/app/frontend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")

if not BASE_URL:
    raise RuntimeError("REACT_APP_BACKEND_URL is not set")

API_BASE = BASE_URL.rstrip("/") + "/api"


@pytest.fixture(scope="session")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="session")
def user_credentials():
    unique = uuid.uuid4().hex[:10]
    return {
        "email": f"test_export_{unique}@example.com",
        "password": "TestPass123!",
    }


@pytest.fixture(scope="session")
def registered_user(api_client, user_credentials):
    # Auth module: register + login
    response = api_client.post(f"{API_BASE}/auth/register", json=user_credentials, timeout=30)
    assert response.status_code == 200, response.text

    data = response.json()
    assert isinstance(data.get("access_token"), str) and len(data["access_token"]) > 10
    assert data.get("token_type") == "bearer"
    assert data["user"]["email"] == user_credentials["email"]
    assert data["user"]["contact_completed"] is False

    return {
        "token": data["access_token"],
        "user": data["user"],
    }


@pytest.fixture(scope="session")
def auth_headers(registered_user):
    return {"Authorization": f"Bearer {registered_user['token']}"}


@pytest.fixture(scope="session")
def generated_report(api_client, auth_headers):
    # Reports module: generate report
    payload = {"product_name": "Organic Honey"}
    response = api_client.post(
        f"{API_BASE}/reports/generate",
        json=payload,
        headers=auth_headers,
        timeout=120,
    )
    assert response.status_code == 200, response.text
    report = response.json()

    assert report["product_name"] == payload["product_name"]
    assert isinstance(report.get("id"), str) and len(report["id"]) > 5
    assert isinstance(report.get("user_id"), str) and len(report["user_id"]) > 5
    assert isinstance(report.get("created_at"), str)
    assert report.get("saved_to_history") is True

    report_sections = report.get("report", {})
    required_sections = [
        "executive_summary",
        "product_overview",
        "major_applications",
        "global_market_size",
        "import_trends_last_5_years",
        "top_importing_countries",
        "buyer_industries",
        "top_exporting_countries",
        "pricing_analysis_estimated_export_prices",
        "export_opportunities",
        "country_ranking",
        "scoring_methodology_explanation",
        "barriers_for_manufacturers",
        "certifications_required",
        "key_trade_shows",
        "indian_government_and_institutional_support",
        "export_readiness_requirements",
        "role_of_altus_exports",
        "buyer_conversion_strategy",
    ]
    for section in required_sections:
        assert section in report_sections, f"Missing report section: {section}"

    assert isinstance(report_sections["import_trends_last_5_years"], list)
    assert isinstance(report_sections["major_applications"], list)
    assert isinstance(report_sections["top_importing_countries"], list)
    assert isinstance(report_sections["buyer_industries"], list)
    assert isinstance(report_sections["top_exporting_countries"], list)
    assert isinstance(report_sections["pricing_analysis_estimated_export_prices"], dict)
    assert isinstance(report_sections["key_trade_shows"], list)
    assert isinstance(report_sections["export_opportunities"], list)
    assert isinstance(report_sections["country_ranking"], list)
    assert isinstance(report_sections["scoring_methodology_explanation"], str)

    return report


def test_api_root_health(api_client):
    # Health/status module
    response = api_client.get(f"{API_BASE}/", timeout=15)
    assert response.status_code == 200
    data = response.json()
    assert data.get("message") == "Hello World"


def test_register_and_return_user_payload(registered_user, user_credentials):
    assert registered_user["user"]["email"] == user_credentials["email"]
    assert registered_user["user"]["contact_completed"] is False


def test_login_with_registered_credentials(api_client, user_credentials):
    # Auth module: login
    response = api_client.post(f"{API_BASE}/auth/login", json=user_credentials, timeout=30)
    assert response.status_code == 200

    data = response.json()
    assert isinstance(data.get("access_token"), str) and len(data["access_token"]) > 10
    assert data["user"]["email"] == user_credentials["email"]


def test_me_requires_token(api_client):
    response = api_client.get(f"{API_BASE}/me", timeout=15)
    assert response.status_code == 401
    data = response.json()
    assert "detail" in data


def test_get_profile_with_token(api_client, auth_headers, user_credentials):
    # User profile module: protected route check
    response = api_client.get(f"{API_BASE}/me", headers=auth_headers, timeout=15)
    assert response.status_code == 200

    data = response.json()
    assert data["email"] == user_credentials["email"]
    assert isinstance(data["id"], str)
    assert data["contact_completed"] is False


def test_save_contact_profile_and_verify_persistence(api_client, auth_headers):
    # Contact module: save + read back persistence
    payload = {
        "name": "Test User",
        "designation": "Export Manager",
        "email": "contact.test@example.com",
        "phone": "+1-555-0123",
        "company_name": "TEST_Exports Ltd",
        "website": "https://example.com",
    }

    save_response = api_client.put(f"{API_BASE}/me/contact", json=payload, headers=auth_headers, timeout=30)
    assert save_response.status_code == 200

    save_data = save_response.json()
    assert save_data["contact_completed"] is True
    assert save_data["contact_details"]["name"] == payload["name"]
    assert save_data["contact_details"]["company_name"] == payload["company_name"]

    me_response = api_client.get(f"{API_BASE}/me", headers=auth_headers, timeout=15)
    assert me_response.status_code == 200
    me_data = me_response.json()
    assert me_data["contact_completed"] is True
    assert me_data["contact_details"]["designation"] == payload["designation"]
    assert me_data["contact_details"]["website"] == payload["website"]


def test_generate_report_returns_required_sections(generated_report):
    report_sections = generated_report["report"]
    assert all(
        key in report_sections
        for key in [
            "executive_summary",
            "product_overview",
            "import_trends_last_5_years",
            "major_applications",
            "top_importing_countries",
            "buyer_industries",
            "pricing_analysis_estimated_export_prices",
            "export_opportunities",
            "country_ranking",
            "role_of_altus_exports",
            "buyer_conversion_strategy",
        ]
    )


def test_list_reports_contains_generated_report(api_client, auth_headers, generated_report):
    # Reports module: list saved reports
    response = api_client.get(f"{API_BASE}/reports", headers=auth_headers, timeout=30)
    assert response.status_code == 200

    data = response.json()
    assert isinstance(data, list)
    assert any(item["id"] == generated_report["id"] for item in data)


def test_get_report_detail_returns_generated_report(api_client, auth_headers, generated_report):
    # Reports module: detail retrieval
    response = api_client.get(f"{API_BASE}/reports/{generated_report['id']}", headers=auth_headers, timeout=30)
    assert response.status_code == 200

    data = response.json()
    assert data["id"] == generated_report["id"]
    assert data["product_name"] == generated_report["product_name"]
    assert "product_overview" in data["report"]
