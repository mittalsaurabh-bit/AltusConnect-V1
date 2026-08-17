# AGENTS.md

## Cursor Cloud specific instructions

Altus Connect is a full‑stack "Global Export Opportunity Report" generator:

- **Backend**: FastAPI (`backend/server.py`, single large module) served with `uvicorn`, using MongoDB via `motor`. All routes are under the `/api` prefix.
- **Frontend**: React (CRA + CRACO) in `frontend/`, package manager is **yarn** (see `packageManager` in `frontend/package.json`; there is no committed lockfile).
- **Database**: MongoDB (installed as a system service during environment setup; not bundled with the repo).
- **AI**: OpenAI models via the Emergent LLM proxy (`emergentintegrations` package + `EMERGENT_LLM_KEY`). Email via Resend (`RESEND_API_KEY`).

### Required env files (not committed — `*.env` is gitignored)

These files persist in the VM snapshot once created, but recreate them if missing.

`backend/.env`:
```
MONGO_URL="mongodb://localhost:27017"
DB_NAME="altus_connect"
JWT_SECRET_KEY="dev-local-jwt-secret-change-me"
CORS_ORIGINS="*"
EMERGENT_LLM_KEY="dev-placeholder-emergent-llm-key"
RESEND_API_KEY=""
```
`frontend/.env`:
```
REACT_APP_BACKEND_URL=http://localhost:8001
```

`backend/server.py` reads `MONGO_URL`, `DB_NAME`, `JWT_SECRET_KEY`, `EMERGENT_LLM_KEY` at **import time** — the server will not start unless all four are present (a placeholder value is fine for `EMERGENT_LLM_KEY`).

### Running the services

Start each in its own tmux session (there is no systemd in this VM):

- **MongoDB**: `mongod --dbpath /var/lib/mongodb --logpath /var/log/mongodb/mongod.log --bind_ip 127.0.0.1 --port 27017` (the `/var/lib/mongodb` and `/var/log/mongodb` dirs are owned by the `ubuntu` user).
- **Backend** (port 8001, matches `REACT_APP_BACKEND_URL`): from `backend/`, `. .venv/bin/activate && uvicorn server:app --host 0.0.0.0 --port 8001 --reload`.
- **Frontend** (port 3000): from `frontend/`, `PORT=3000 BROWSER=none yarn start`.

### Key caveats (non-obvious)

- **AI features need a real `EMERGENT_LLM_KEY`.** Without it, product validation and report/section generation return HTTP 502 (`"Unable to generate product-specific data"`). Auth, profile/contact, lead capture, and starting a report session all work **without** any secret.
- **The Purchase Managers feature needs pre-loaded data.** The ~664k-contact dataset lives only in MongoDB (imported from the large `purchase_managers_*.xlsx/csv` files at repo root); a fresh DB is empty, so that section returns empty results until data is imported via `/api/purchase-managers/*`.
- **`emergentintegrations` is not on PyPI.** Install it from Emergent's index: `pip install emergentintegrations==0.1.0 --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/`.
- **passlib prints a harmless `bcrypt has no attribute '__about__'` warning** on the first hash with modern `bcrypt` (4.x). It does not break auth — register/login still return 200.

### Lint / test

- **Lint**: backend `flake8 server.py` and `black --check server.py` (no repo config; existing code has many pre‑existing E501/W293 style hits — not something to "fix"). Frontend ESLint runs automatically during `yarn start`/`yarn build` (config is inline in `frontend/craco.config.js`).
- **Tests**: `backend/tests/` are **integration** tests that hit a live backend. Run MongoDB + backend first, then from `backend/`: `REACT_APP_BACKEND_URL=http://localhost:8001 python -m pytest tests/ -q`.
  - Auth/health/profile/lead tests pass locally. Report/validation tests require a real `EMERGENT_LLM_KEY` (otherwise 502).
  - `test_iteration11_features.py` and `test_iteration12_features.py` hardcode a dead remote `*.preview.emergentagent.com` URL and cannot pass locally (all 404). The other test files honor `REACT_APP_BACKEND_URL`.
