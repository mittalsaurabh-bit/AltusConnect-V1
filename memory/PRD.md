# PRD - Altus Exports Global Export Opportunity Dashboard

## Original Problem Statement
Build a website app where users enter a product name and backend AI generates export intelligence shown in a beautiful dashboard.

## Updated User Requirements
- Guest users must generate reports without creating login.
- Login should remain optional; logged-in users can save report history.
- Dashboard should be significantly improved with top menu tabs for report sections.
- Report must include detailed sections:
  1) Product Overview
  2) HS Code Classification
  3) Global Market Overview
  4) Top Importing Countries (values + trends)
  5) Major Importing Companies / Buyers
  6) Key Exporting Countries
  7) Global Trade Data & Trends
  8) Pricing Insights
  9) Regulatory & Compliance Requirements
  10) Industries Driving Demand
  11) Market Entry Strategy for Exporters
  12) Strategic Export Opportunity Analysis
  13) Challenges & Risks
  14) Recommendations for Exporters
  15) How Altus Exports Can Help You Access These Markets
- Add lead-generation form and show official contact details:
  - info@altusconnect.com
  - +1 646 762 5015
  - +91 99583 77053

## Architecture Decisions
- Frontend: React + Tailwind + shadcn/ui + Sonner + React Router
- Backend: FastAPI + MongoDB (Motor) + JWT auth
- AI: GPT-5.2 via emergentintegrations on backend
- Guest-first generation endpoint with optional token-based save behavior

## Implemented
- Guest-first dashboard route (`/dashboard`) with no login barrier.
- Optional auth modal on dashboard (login/register) for save-history capability.
- Backend report generation supports both guest and logged-in users:
  - Guest: generates report immediately (not saved)
  - Logged-in: generates and saves report history
- Redesigned dashboard with top tab navigation for sectioned report reading.
- Report schema upgraded to 15 required sections.
- Added lead capture backend endpoint (`/api/leads`) and integrated frontend forms.
- Added official Altus contact information in dashboard sections and contact card.
- Saved report history block for authenticated users.
- Updated/expanded backend API tests for guest-first and new report structure.

## Prioritized Backlog
### P0
- Add retry/fallback logic for occasional LLM output irregularities.
- Add caching for repeated product requests to improve speed/cost.

### P1
- Export report to downloadable PDF/Doc format.
- Add report comparison mode across multiple products.

### P2
- Team workspaces with shared report libraries.
- CRM integration (auto-push qualified lead submissions).

## Next Tasks
1. Add robust retry + output normalization guardrail for AI responses.
2. Add PDF export and branded report templates for sales sharing.
3. Add historical analytics (trend change between saved reports).
