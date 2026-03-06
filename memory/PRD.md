# PRD - Altus Connect Export Opportunity Platform

## Original + Updated Requirements
- Build web app to generate export intelligence from a product name using GPT backend.
- Guest users should generate reports without login.
- Login is optional and used for saved history.
- Dashboard must be high-quality with top tab navigation by report section.
- Include lead-generation section + contact details.
- Brand correction: use **ALTUS CONNECT** (not Altus Exports).
- Product input should exist on **Home page only**.
- Add provided Altus Connect logo to website.

## Architecture Decisions
- Frontend: React + Tailwind + shadcn/ui + Sonner + React Router
- Backend: FastAPI + MongoDB + JWT
- AI: GPT-5.2 via emergentintegrations
- Guest-first generation endpoint with optional auth save behavior

## Implemented
- Home page now contains the only product input form; submit routes to dashboard with query-based auto-generation.
- Dashboard input removed; dashboard now consumes product from Home and auto-loads report.
- Added provided Altus Connect logo (`/frontend/public/altus-connect-logo.png`) in Home and Dashboard headers.
- Updated all visible branding to **Altus Connect**.
- Updated report schema and UI section key to `how_altus_connect_can_help_you_access_these_markets` (with backend compatibility fallback).
- Optional login modal still available on dashboard; logged-in users get saved history.
- Lead flow remains active with `/api/leads` and Altus Connect contact details.

## Prioritized Backlog
### P0
- Add stronger AI output retry/repair guardrails for occasional empty/malformed outputs.
- Add server-side caching by product for faster repeated generation.

### P1
- Add PDF export for reports.
- Add side-by-side comparison between two products.

### P2
- CRM sync for lead submissions.
- Team workspaces and shared report libraries.

## Next Tasks
1. Add report export (PDF) with Altus Connect branding.
2. Add product compare mode and trend delta view.
3. Add lead scoring + routing rules for sales follow-up.
