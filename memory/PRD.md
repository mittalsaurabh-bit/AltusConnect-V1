# PRD - Altus Connect Export Opportunity Platform

## Latest User Changes
- Remove extra top text branding; show logo only.
- Remove home-page photo.
- Product input must be on Home only (full-width input, button below).
- Show Register alongside Login.
- Improve Home page design quality.

## What was implemented now
- Landing page rebuilt:
  - Logo-only top-left branding
  - Login + Register buttons side-by-side
  - Full-width product input with button below
  - Removed hero photo section
  - Added stronger value-section cards for a better home UX
- Dashboard updated:
  - No product input field (generation only triggered from Home query)
  - Auto-generates report from Home product input
  - Logo kept in top bar, brand text removed
- Auth page now supports `?mode=login|register` for direct Login/Register routing.
- Verified end-to-end: Home input -> Dashboard auto report -> tabbed sections working.

## Backlog
### P0
- Add optional loading skeleton states on dashboard tabs for smoother transitions.
### P1
- PDF export with brand styling.
### P2
- CRM/lead scoring automation.
