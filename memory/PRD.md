# PRD - Altus Dashboard Redesign (Light Theme + Left Menu)

## Implemented in this iteration
1. Replaced logo with attached high-resolution file (`/altus-connect-logo.png`).
2. Made logo clickable to Home where logo appears (Landing, Dashboard, Auth).
3. Shifted UI to lighter visual theme (updated global tokens + lighter surface styling).
4. Rebuilt dashboard with **left-side menu** and section structure:
   - Executive Summary
   - Product Overview
   - Major Applications
   - Global Market Size
   - Import Trends (Last 5 Years)
   - Top Importing Countries
   - Buyer Industries
   - Top Exporting Countries
   - Pricing Analysis (Estimated Export Prices)
   - Export Opportunities
   - Barriers for Manufacturers
   - Certifications Required
   - Key Trade Shows
   - Indian Government & Institutional Support
   - Export Readiness Requirements
   - Role of Altus Exports
   - Buyer Conversion Strategy
5. Added visualization-rich dashboard:
   - Bar chart (Import Trends)
   - Pie chart (Buyer Industries)
   - Tables (Top Importing/Exporting Countries + Pricing)
6. Updated backend report schema to provide chart/table-ready data and validated successful generation.

## Validation
- End-to-end tested: Home -> Dashboard auto-generation.
- Verified left sidebar navigation, chart rendering, and logo-to-home behavior.
