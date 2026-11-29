# VME Agent and Prompt Guide

Use these prompts in the numbered order below for a complete feature or change. Apply each prompt only within its scope, preserve unrelated behavior, and verify with the smallest relevant command.

## Prompt index

| # | Prompt | Primary document or code area |
|---|---|---|
| 1 | PRD and requirements | `PRD.md` |
| 2 | Product design | `DESIGN.md` |
| 3 | Architecture | `ARCHICECTECTURE.md` |
| 4 | Database | `DATABASE.md` |
| 5 | API | `API.md` |
| 6 | Agent guide | `AGENTS.md` |
| 7 | Project implementation | frontend and backend |
| 8 | Setup | environment and deployment |
| 9 | Feature development | scoped feature implementation |
| 10 | Authentication and security | `backend/auth.js` and tests |
| 11 | MCP connection | MCP capability and consent design |
| 12 | Integrations | approved external services |
| 13 | Testing and QA | `backend/*.test.js` |
| 14 | Debugging | reproduction and root-cause fix |
| 15 | Delivery and review | validation and final summary |

## 1. PRD and requirements
Define the problem, users, jobs, scope, acceptance criteria, constraints, and explicitly excluded capabilities. Update `PRD.md` without changing implementation.

## 2. Product design
Define the interface hierarchy, booking flow, states, accessibility, and responsive behavior. Update `DESIGN.md` and do not invent production integrations.

## 3. Architecture
Map browser, Node.js server, SQLite, SMTP, static assets, deployment, and future service boundaries. Update `ARCHICECTECTURE.md`.

## 4. Database
Define tables, keys, constraints, indexes, lifecycle, cleanup, secrets, backup, and migration behavior. Update `DATABASE.md` and the SQLite implementation together.

## 5. API
Document routes, methods, request and response shapes, status codes, origin rules, limits, and privacy boundaries. Update `API.md` and `backend/server.js` or `backend/auth.js` as required.

## 6. Agent guide
Document repository conventions, prompt scope, operating rules, and expected verification. Update `AGENTS.md`.

## 7. Project implementation
Implement the approved feature end-to-end across frontend, backend, database, tests, and documentation. Avoid unrelated UI or architecture changes.

## 8. Setup
Update Node.js prerequisites, dependency installation, environment variables, local startup, Docker, and Render configuration. Verify setup without exposing credentials.

## 9. Feature development
Implement one narrow feature using existing UI patterns, browser state, backend helpers, and test conventions. Include loading, success, empty, denied, and error behavior.

## 10. Authentication and security
Add or correct registration, login, verification, reset, sessions, role authorization, input validation, cookies, and secret handling. Test positive and negative paths.

## 11. MCP connection
Before integration, define the MCP purpose, server trust, required tools, permissions, user consent, timeouts, and fallback behavior. Do not install or connect a server unless explicitly approved.

## 12. Integrations
Add one approved external service behind an adapter. Document configuration, retries, failure mapping, privacy impact, and secret storage. Keep credentials out of source control.

## 13. Testing and QA
Add focused Node tests for behavior that could regress. Cover the changed success path and relevant edge cases, then run `npm test`.

## 14. Debugging
Reproduce the failure, collect the smallest useful evidence, identify the root cause, apply a surgical fix, and rerun the focused test.

## 15. Delivery and review
Summarize changed files and behavior, list validation commands and results, identify unverified areas, and call out residual security or deployment risks.

## Recommended execution order
1. Requirements and design: prompts 1-3.
2. Data and interfaces: prompts 4-6.
3. Implementation: prompts 7-12.
4. Verification: prompts 13-15.

## Agent operating rules
- Inspect existing code before editing.
- Follow existing patterns and test conventions.
- Make no unrelated changes.
- Do not commit secrets or personal location data.
- Treat demo-only chat, tracking, calls, payments, and bookings as non-production features.
- Report exact validation commands and outcomes.
