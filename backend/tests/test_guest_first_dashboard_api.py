import os
import time
import uuid

import pytest
import requests
from dotenv import load_dotenv

# Guest-first dashboard + lead capture critical API regression tests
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
        "email": f"test_guest_first_{unique}@example.com",
        "password": "TestPass123!",
    }


@pytest.fixture(scope="session")
def auth_headers(api_client, user_credentials):
    register_response = api_client.post(f"{API_BASE}/auth/register", json=user_credentials, timeout=30)
    assert register_response.status_code == 200, register_response.text

    token = register_response.json().get("access_token")
    assert isinstance(token, str) and len(token) > 10
    return {"Authorization": f"Bearer {token}"}


def _try_generate_report(api_client, payload, headers=None, attempts=2):
    last_response = None
    for _ in range(attempts):
        response = api_client.post(
            f"{API_BASE}/reports/generate",
            json=payload,
            headers=headers,
            timeout=120,
        )
        last_response = response

        if response.status_code == 200:
            return response

        # Budget exhausted is an infra dependency state; stop retries and skip caller test.
        if response.status_code == 402:
            return response

        time.sleep(2)

    return last_response


def test_guest_can_access_generate_report_endpoint_without_auth(api_client):
    payload = {"product_name": "Organic Spices"}
    response = _try_generate_report(api_client, payload=payload, headers=None, attempts=3)

    if response.status_code == 402:
        pytest.skip("AI key budget exceeded (402). Cannot validate report generation semantics in this run.")

    assert response.status_code == 200, response.text
    data = response.json()

    assert data["product_name"] == payload["product_name"]
    assert data["user_id"] is None
    assert data["saved_to_history"] is False

    report = data["report"]
    assert isinstance(report["how_altus_exports_can_help_you_access_these_markets"], str)
    assert len(report["how_altus_exports_can_help_you_access_these_markets"].strip()) > 0


def test_reports_history_requires_authentication(api_client):
    response = api_client.get(f"{API_BASE}/reports", timeout=30)
    assert response.status_code == 401

    data = response.json()
    assert "detail" in data


def test_authenticated_report_saved_to_history(api_client, auth_headers):
    payload = {"product_name": "Cotton Yarn"}
    response = _try_generate_report(api_client, payload=payload, headers=auth_headers, attempts=3)

    if response.status_code == 402:
        pytest.skip("AI key budget exceeded (402). Cannot validate authenticated report save semantics.")

    assert response.status_code == 200, response.text
    report_data = response.json()

    assert report_data["product_name"] == payload["product_name"]
    assert isinstance(report_data["user_id"], str)
    assert report_data["saved_to_history"] is True

    list_response = api_client.get(f"{API_BASE}/reports", headers=auth_headers, timeout=30)
    assert list_response.status_code == 200
    list_data = list_response.json()
    assert any(item["id"] == report_data["id"] for item in list_data)


def test_lead_capture_submission_with_official_contact_flow(api_client):
    payload = {
        "name": "Guest Lead QA",
        "designation": "Export Analyst",
        "email": "guest.lead.qa@example.com",
        "phone": "+1-646-762-5015",
        "company_name": "TEST_Guest First Exports",
        "website": "https://example.org",
        "message": "Need support for market entry in EU and GCC markets for our product line.",
        "product_name": "Basmati Rice",
    }

    response = api_client.post(f"{API_BASE}/leads", json=payload, timeout=30)
    assert response.status_code == 200, response.text

    data = response.json()
    assert isinstance(data.get("id"), str) and len(data["id"]) > 5
    assert data.get("status") == "received"
    assert "Altus" in data.get("message", "")
