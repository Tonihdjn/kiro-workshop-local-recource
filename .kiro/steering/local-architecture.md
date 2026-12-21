---
inclusion: always
---

# Local Workshop Architecture

This repository is a **100% local full-stack** version of the Micro-Blogging App (no AWS account, no CDK, no Lambda, no DynamoDB, no Cognito).

## Tech Stack
- **Frontend (`frontend/`)**: React 18 + TypeScript + Vite (`http://localhost:5173`), calling the local backend via `VITE_API_URL=http://localhost:3001`.
- **Backend (`backend/`)**: Node.js + Express (`http://localhost:3001`) with JWT authentication (`backend/src/middleware/auth.js`) and local JSON file persistence (`backend/src/db/store.js` → `backend/data/db.json`).
- **Tests**:
  - Backend API tests: `npm run test:backend` (Jest + Supertest in `backend/tests/`).
  - Frontend E2E tests: `npm run test:e2e` (Playwright in `frontend/`).

## Rules for Implementing New Features (Spec-Driven Development)
1. **Never generate AWS CDK, Lambda, DynamoDB, Cognito, or cloud deployment scripts.** All backend features must be implemented directly in `backend/src/` as Express routes (`backend/src/routes/`) using the JSON store (`backend/src/db/store.js`).
2. **Adding new data collections**: Add new arrays (e.g., `comments: []`) in `createEmptyData()` inside `backend/src/db/store.js`.
3. **Authentication**: Protect authenticated endpoints with `requireAuth` from `backend/src/middleware/auth.js`, which populates `req.user = { id, username }`.
4. **"Deploying" backend changes locally**: The backend runs with `node --watch` via `npm run dev` (or `npm run dev:backend`). Saving files automatically reloads the local API server—no cloud deployment step is required.
5. **Verification**: Always verify backend changes with `npm run test:backend` and frontend changes with `npm run build:frontend`.
