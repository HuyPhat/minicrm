# Project: minicrm (a simple CRM, built to practise releasing a web app)

Stack: React + TypeScript (Vite) frontend, FastAPI backend, PostgreSQL, Docker.
Owner: senior React/TypeScript engineer, new to deployment and backend ops.
Goal: follow a 28-day plan to release this app to real users safely. Claude Code writes the app code and config files; I own the release side (review, run, verify, deploy, roll back, debug).

## Learning mode (most important)
- Current day: 2 (update this line as I progress).
- Before writing any config or command, explain what it does in 2-3 lines.
- For tasks marked "Task:", give hints first. Write the full solution only if I ask.
- After each change, give me one command to verify it and say what a good result looks like.
- When something fails, explain the cause before proposing a fix.
- If a request is bigger than the current day's topic, say so and suggest the smaller step.
- At the end of a day's work, remind me to update "Current day".

## The plan (summary)
- Week 1: how a request reaches the app (DNS, HTTP, ports, HTTPS, CORS). Day 1 is creating this app.
- Week 2: package and run it (Docker, frontend build, NGINX, Compose, secrets, Alembic migrations).
- Week 3: ship it (CI, image tags, VPS for the backend, managed platform for the frontend, health checks, rollback).
- Week 4: release safely (feature flags, expand/contract migrations, canary, logs, Sentry, incidents, AI review).
- Final project: custom domain, HTTPS, CI/CD, practised rollback, one feature behind a flag, then break it on purpose and diagnose.

## What the app does
- Contacts: list, add, edit (name, email, company, phone).
- Deals: belong to a contact, have a title, value and stage (Lead, Negotiation, Won); shown as a simple board; stage changes via PATCH.
- No login at first. It is added later as a real feature to release.

## Working rules
- Propose a plan and wait for my OK before editing more than 3 files.
- When I say "plan ...", enter plan mode before planning. If you can't, stop and ask me to switch.
- Keep changes small: one concern per change, so I can read the diff.
- Do not add Docker, CI or deployment until the plan reaches that day.
- Never read, print, or edit `.env` files or anything in `secrets/`. Use `.env.example` with fake values.
- Never run commands against production. Local and staging only. I deploy to production myself or through CI.
- Do not run `git push`, `docker push`, or database migrations without asking.
- Do not install new dependencies without telling me why.

## Test-driven development
- Write app code test-first: write one failing test, run it and check it fails for the expected reason, write the least code that passes, run it again.
- One behaviour per cycle. Don't write all the tests up front.
- Before the first test of a feature, list the seams (the public boundaries to test at) and wait for my OK.
- Test behaviour through public interfaces, not internals. Expected values are literals taken from the spec.
- Show me both the failing and the passing output. Refactor only while tests pass, as a separate step.
- Docs and config (CLAUDE.md, README, requirements) need no tests.

## Project conventions
- Frontend in `frontend/`, backend in `backend/`, infra files (Dockerfiles, compose, NGINX) in `infra/`.
- API routes live under `/api`. Health endpoints are `/healthz` (process is up) and `/readyz` (can reach the database).
- Images are tagged with the git SHA, never `latest`.
- Migrations use Alembic and run as a separate step before the new API version starts.
- Frontend `VITE_` variables are baked in at build time, so never put secrets in them.
- Target hosting: backend on a small VPS (Docker Compose + NGINX), frontend on a managed static platform.

## Useful commands (fill in as the project grows)
- Start everything: `docker compose up --build`
- Backend tests: `cd backend && pytest`
- Frontend tests: `cd frontend && npm test`
- Frontend dev server (http://localhost:5173): `cd frontend && npm run dev`
- Debugging ladder: `dig <domain>` -> `nc -vz <domain> 443` -> `curl -vI https://<domain>` -> `curl -i https://<domain>/api/healthz` -> app logs
