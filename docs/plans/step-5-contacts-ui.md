# Day 1, step 5: contacts UI (React + TypeScript)

Status: **proposed, waiting for OK.** Nothing is built yet.
Written by a sub-agent pinned to Opus (`model: opus`), from the requirements, `CLAUDE.md` and `backend/main.py`. Saved here unchanged except for this header and one correction (see Notes).

## Goal
Build a `frontend/` app (Vite, React, TypeScript) that lists contacts and has one form for both add and edit. It talks to the real FastAPI backend at a base URL taken from `VITE_API_URL`. It shows server errors: per-field 422 messages, the 404 "Contact not found", and "could not reach the API". Deals are step 6 and out of scope.

## Concepts (short)
- **Origin** = scheme + host + port. `http://localhost:5173`, `http://127.0.0.1:5173` and `http://localhost:8000` are three different origins. The backend allows only the first.
- **CORS is enforced by the browser, not the server.** The server only sends headers saying who may read its responses. `curl` ignores CORS entirely, so CORS is not a security boundary for the API.
- **Simple vs preflighted requests.** `GET /api/contacts` has no custom headers, so the browser sends no preflight. `POST`/`PUT` with `Content-Type: application/json` make the browser first send `OPTIONS` (the preflight). The backend allows `Content-Type` (`allow_headers=["Content-Type"]`), so this works. Adding any other header later (for example `Authorization` when login arrives) will break it until the backend allows that header.
- **`VITE_` variables are baked in at build time.** `import.meta.env.VITE_API_URL` is replaced with a string in `dist/` when you run `npm run build`. Changing it means rebuilding, not restarting. Anyone can read it in the JS bundle, so never put a secret in it.
- **Why not use the Vite dev proxy?** The proxy would make dev same-origin and hide CORS. But production is cross-origin (static host plus VPS), so it is better to meet CORS now, locally.

## Seams (OK needed before the first test)
| Seam | What it catches | What it misses |
|---|---|---|
| **API client** (`src/api.ts`: `listContacts`, `createContact`, `updateContact`), with `fetch` faked | URL built from `VITE_API_URL`; method; `Content-Type` header; body shape (blank optional fields sent as `null`); non-2xx turned into an `ApiError` with status, 422 field messages and 404 detail | Real network, CORS, whether the backend still matches this contract |
| **Rendered component** (`<Contacts />` rendered in jsdom, driven by role/label queries and user-event), with `fetch` faked to return backend-shaped JSON | What the user sees: list, add, edit, error messages, the form resetting/prefilling. It runs through the real client, so the two are tested together | Real browser layout, real CORS, React StrictMode double effects, real backend behaviour |
| **Manual browser + curl check** (not automated) | CORS preflight, origin mismatch, baked-in env var, the real backend | Nothing is automated, so it can regress silently until CI or an end-to-end test exists (Week 3) |

**What is faked, and why.** Only `fetch`, via `vi.stubGlobal('fetch', vi.fn(...))`, and `VITE_API_URL`, via `vi.stubEnv`. `fetch` is the real boundary between the app and the outside world. Faking it there, rather than with `vi.mock('./api')`, means the component tests also exercise the real client. Fake responses use literal bodies copied from `main.py` (for example the 422 shape `{"detail":[{"type":"string_too_short","loc":["body","name"],"msg":"String should have at least 1 character"}]}`).

The exact pydantic `msg` text comes from memory of pydantic v2. Check it once with `curl` before using it as the literal.

## Cycles (one behaviour each; red reason in brackets)
API client (`src/api.test.ts`):
1. `listContacts()` GETs `${VITE_API_URL}/api/contacts` and returns the array. [red: `Failed to resolve import "./api"`]
2. `createContact()` POSTs JSON with `Content-Type: application/json`, sends blank email/company/phone as `null`, and returns the created contact. [red: `TypeError: createContact is not a function`]
3. `updateContact(id, ...)` PUTs the full contact to `/api/contacts/{id}`. [red: `TypeError: updateContact is not a function`]
4. A 422 response rejects with an `ApiError` whose field errors map `name` to the `msg`. [red: the promise resolved; the test expected a rejection]
5. A 404 response rejects with the message `Contact not found`, read from `detail`. [red: wrong or missing message]
6. A missing `VITE_API_URL` throws `VITE_API_URL is not set` instead of calling `undefined/api/contacts`. [red: fetch was called and nothing threw] (depends on decision 3)

Component (`src/Contacts.test.tsx`):
7. It lists the contacts returned by the API: name, email, company, phone. [red: `Failed to resolve import "./Contacts"`]
8. It shows an alert "Could not reach the API" when `fetch` rejects (`TypeError`). This is exactly what a CORS failure looks like to JavaScript. [red: `findByRole('alert')` times out]
9. Filling the form and pressing Add sends a POST, and the new contact appears in the list. [red: no textbox labelled "Name"]
10. A 422 response shows `String should have at least 1 character` next to Name (for example when Name is only spaces, which the browser's `required` attribute does not block). [red: message not found]
11. Pressing Edit on a row fills the form; Save sends a PUT and the row updates. [red: no "Edit" button]
12. (Optional) Editing a contact that no longer exists shows `Contact not found`. [red: alert not found]

Refactoring happens only while tests are green, as a separate commit.

## Files
**Generated** by `npm create vite@9.4.0 frontend -- --template react-ts`, committed untouched as their own commit so later diffs stay readable:
- `package.json`, `index.html`, `vite.config.ts`
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`
- `.gitignore` (the template ships it as `_gitignore`), `.oxlintrc.json`, `README.md`
- `public/*`, `src/main.tsx`, `src/App.tsx`, `src/App.css`, `src/index.css`, `src/assets/*`

**Hand-written or edited** (more than 3 files, so this plan needs approval):
1. `frontend/vite.config.ts`: add `/// <reference types="vitest/config" />` and `test: { environment: 'jsdom' }` (form confirmed in the Vitest docs).
2. `frontend/package.json`: add a `"test": "vitest"` script.
3. `frontend/src/api.ts` and `frontend/src/api.test.ts`
4. `frontend/src/Contacts.tsx` and `frontend/src/Contacts.test.tsx`. The test file calls `afterEach(cleanup)` itself, because Testing Library's auto-cleanup needs Vitest globals and those are not turned on. That means no setup file.
5. `frontend/src/App.tsx`: render `<Contacts />` instead of the demo. Delete the demo assets and `App.css` in a separate commit.
6. `frontend/.env.example`, containing `VITE_API_URL=http://localhost:8000`. **You create this** (permission rule). Copy it to `frontend/.env.local`, which `.gitignore` already ignores via `.env.*`.
7. `CLAUDE.md` "Useful commands": add `cd frontend && npm run dev`. Only if you want it.

## Dependencies
- **From the template (no choice needed):** react, react-dom ^19.3.1; vite; @vitejs/plugin-react ^6.3; typescript ~7.0.2; @types/react, @types/react-dom, @types/node; oxlint.
- **Added (dev only):**
  - `vitest@5.1.2`: test runner that reuses the Vite config. Peer dependencies accept vite ^8 and Node ^24.
  - `jsdom@31.0.1`: a DOM for component tests.
  - `@testing-library/react@16.3.3`: renders components and gives role/label queries.
  - `@testing-library/dom`: **required.** It is a peer dependency of RTL 16 and is not installed automatically. Latest version not checked (expect ^10).
  - `@testing-library/user-event@14.6.14`: **not strictly needed.** RTL's `fireEvent` is enough, but user-event types and clicks the way a real user does. Recommended.
- **Deliberately not added:** MSW (faking `fetch` is enough), jest-dom (`getByRole` already throws when nothing matches), axios, react-query, a router, a form library, a CSS framework.

## Decisions needing your OK
1. The seams above, and faking `fetch` rather than mocking the module.
2. Calling the backend cross-origin through `VITE_API_URL`, instead of using the Vite proxy.
3. When `VITE_API_URL` is missing: **throw a clear error** (recommended), or silently fall back to `http://localhost:8000`. The fallback is dangerous: a production build would point real users at their own machine.
4. Blank optional fields are sent as `null`, not `""`. The backend stores whatever it receives.
5. user-event: yes or no.
6. Commit order: scaffold, test tooling, api cycles, component cycles, demo cleanup.
7. Optional cycle 12: in or out.

## Verify
1. Unit tests: `cd frontend && npx vitest run`
   - Good result: all test files pass, 0 failed.
   - Show the red and green output for each cycle as you go.
2. Typecheck and build: `npm run build`
   - Good result: `tsc -b` reports no errors and `dist/` is written.
3. Baked-in variable: `grep -o 'http://localhost:8000' dist/assets/*.js`
   - Good result: the URL appears literally in the bundle. That is the build-time lesson.
4. Preflight from the terminal, with the backend running (for example `cd backend && .venv/bin/uvicorn main:app --reload` and local Postgres up):
   ```
   curl -i -X OPTIONS http://localhost:8000/api/contacts \
     -H 'Origin: http://localhost:5173' \
     -H 'Access-Control-Request-Method: POST' \
     -H 'Access-Control-Request-Headers: content-type'
   ```
   - Good result: `200` and `access-control-allow-origin: http://localhost:5173`.
   - Repeat with `Origin: http://localhost:5174`. Expect `400 Disallowed CORS origin` (Starlette's behaviour, from memory; not run).
5. Browser check: `npm run dev`, open `http://localhost:5173`, DevTools, Network tab with the "All" filter, then add a contact.
   - Good result: an `OPTIONS /api/contacts` row (Chrome labels its type "preflight"), then `POST` with status 201. The initial `GET` has no preflight. Editing shows `OPTIONS` then `PUT` with 200.
   - You may see two GETs on load. That is React StrictMode in dev, not a bug.
6. Break it on purpose: open `http://127.0.0.1:5173` instead.
   - Good result: the console shows a CORS error, the page shows "Could not reach the API", and the same curl from the terminal still works. This proves CORS is the browser's rule.

## Risks / unverified
- **TypeScript 7 is the new native compiler.** The template pins it, so keep it, but editor and tool support may lag. Vitest strips types and does not use tsc, so tests are unaffected; `npm run build` is where TS 7 problems would show.
- **create-vite 9.4 may prompt interactively** (for example "install and start now?"). A non-interactive flag was not checked.
- **Not verified:** jsdom 31's engine requirements, the latest `@testing-library/dom` version, and whether jsdom blocks submit for `required` fields. Cycle 10 avoids relying on the last one.
- **The pydantic 422 `msg` text and Starlette's 400 for disallowed preflights are from memory.** Check both once with curl before freezing them as literals.
- **The `CORSMiddleware` origin is hard-coded** (`main.py` already notes this). The deployed frontend will be blocked until Week 3 makes it an env var.
- **`VITE_API_URL` is not typed beyond Vite's default `ImportMetaEnv`.** Skip the type augmentation; add it if TypeScript complains.
- The uvicorn start command above is a guess at how the backend is normally started.

## Notes
- The sub-agent reported the repo as not clean, with ` M CLAUDE.md`, and guessed it was a "Current day" edit. It is the "plan mode" rule line added in this session. Commit it before branching to `feat/contacts-ui`.
- Scratchpad copy of the create-vite template it inspected, safe to delete: `/private/tmp/claude-501/s/678041507324/scratchpad/cv/package/template-react-ts`
