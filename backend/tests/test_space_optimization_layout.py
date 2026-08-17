"""Guardrails so large lead dumps stay out of git while import schema stays valid."""

import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SAMPLE_CSV = ROOT / "data" / "samples" / "purchase_managers.sample.csv"

REQUIRED_COLUMNS = {
    "First Name",
    "Last Name",
    "Title",
    "Company",
    "Email",
    "Seniority",
    "Industry",
    "Keywords",
    "Country",
    "City",
    "State",
    "Person Linkedin Url",
    "Website",
    "# Employees",
    "Annual Revenue",
}

BANNED_ROOT_GLOBS = (
    "purchase_managers_part*",
    "purchase_managers_test.*",
    "*.xlsx",
)


def test_sample_csv_has_importer_columns_and_rows():
    assert SAMPLE_CSV.is_file(), f"Missing sample CSV at {SAMPLE_CSV}"
    with SAMPLE_CSV.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        missing = REQUIRED_COLUMNS - set(reader.fieldnames or [])
        assert not missing, f"Sample CSV missing columns: {sorted(missing)}"
        rows = list(reader)
    assert len(rows) >= 3
    for row in rows:
        assert row["First Name"].strip()
        assert row["Company"].strip()
        assert row["Industry"].strip()


def test_repo_root_does_not_ship_lead_dumps_or_qa_artifacts():
    for pattern in BANNED_ROOT_GLOBS:
        matches = [path.name for path in ROOT.glob(pattern) if path.is_file()]
        assert matches == [], f"Lead dump should not be in repo root: {matches}"
    assert not (ROOT / "purchase_managers.csv").exists()
    assert not (ROOT / "test_reports").exists()
    assert not (ROOT / "=2.0.0").exists()


def test_logo_exists_and_is_web_sized():
    logo = ROOT / "frontend" / "public" / "altus-connect-logo.png"
    assert logo.is_file()
    size = logo.stat().st_size
    assert size > 10_000, "Logo looks empty/corrupt"
    assert size < 400_000, f"Logo is still too large for a 40px UI asset: {size} bytes"
