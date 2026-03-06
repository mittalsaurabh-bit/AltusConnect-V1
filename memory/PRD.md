# PRD - Export Intelligence Dashboard

## Original Problem Statement
Create a web app where a user enters only a product name, backend AI generates export intelligence, and results are shown in a beautiful dashboard.

## Confirmed User Choices
- Model: OpenAI GPT-5.2
- Key: Emergent universal key
- Required sections: market demand, top countries, compliance docs, pricing range, risks
- Must include login + saved report history
- Must include contact details capture (name, designation, email, phone, company name, website)

## Architecture Decisions
- Frontend: React + React Router + Tailwind + shadcn/ui + Sonner toasts
- Backend: FastAPI + Motor (MongoDB) + JWT auth + bcrypt password hashing
- AI Integration: emergentintegrations `LlmChat` using OpenAI GPT-5.2 server-side
- Data model: users collection and reports collection keyed by app-level UUIDs (Mongo `_id` excluded in responses)

## Implemented
- Auth APIs: register/login, JWT-protected profile endpoint
- Contact profile API and onboarding UI form (all requested fields)
- AI report generation API `/api/reports/generate` with structured JSON output
- Saved reports list API and report detail API
- Full frontend flow:
  - Landing page (with app recommendation as web dashboard)
  - Auth page (login/register)
  - Contact onboarding page
  - Dashboard with product input + generated insight widgets
  - Saved reports panel + detail page
- Added comprehensive `data-testid` attributes across interactive/critical UI elements
- Fixed chart rendering warnings by switching to stable custom score bars
- Added backend regression tests from testing iteration (`/app/backend/tests/test_export_app_api.py`)

## Prioritized Backlog
### P0
- Add rate limiting and per-user generation quotas for abuse control
- Add stronger JWT secret rotation strategy and environment hardening

### P1
- Add report filtering/search/sort and pagination for large report history
- Export report as PDF and share link
- Add richer analytics widgets (country comparison trends over time)

### P2
- Team workspaces (multi-user company accounts)
- CRM/email follow-up integration for generated leads
- Localization for multi-language exporter teams

## Next Tasks
1. Add report search + filters + pagination
2. Add PDF export and branded report templates
3. Add prompt presets by product category (agri, textile, chemicals, etc.)
