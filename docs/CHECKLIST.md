# Checklist against the role brief

Status: **met** = built and checked, **note** = built with a caveat.

## Core screens

| Requirement | Status | Where |
|---|---|---|
| Sign up and sign in | met | `src/features/auth` |
| KYC verification flow wired to the API | met | `src/features/kyc` (BVN or NIN in Nigeria, passport or driver's licence elsewhere, selfie) |
| Dashboard: balances, next split, recent activity, verification status | met | `src/features/dashboard` |
| Split-rule builder: fixed amount and percentage, clear validation, no over-allocation | met | `src/features/rules` |
| Beneficiaries and wallets management | met | `src/features/destinations` |
| Transaction history, detail, receipts, statements | met | `src/features/transactions`, `src/features/splits` (receipt and PDF statement are print pages; CSV from the API) |
| Settings and notifications | met | `src/features/settings`, `src/features/notifications` |

## Cross-check against the PRD (frontend items)

| PRD item | Status | Notes |
|---|---|---|
| FR-01 to FR-03 registration, email code with resend, profile and country | met | phone format validated per country |
| FR-04, FR-05 KYC steps and all verification statuses | met | `features/kyc/status.ts` maps provider words to the seven PRD states; pending is never shown as approved |
| FR-06 restrictions explained in the UI | met | `KycNotice` on rules, destinations, wallet move, Run now. The backend still enforces it |
| FR-07, FR-08 salary account details (copy, share) and expected salary date | met | Expected date labelled as an estimate; "awaiting salary" when it has passed with nothing to split |
| FR-09, FR-10 wallets: categories, optional target, save or save and create rule, detail totals | met | Pending amount shown when the API sends it |
| FR-11 move to salary account with confirmation | met | Review step shows source, destination, amount, fees |
| FR-12, FR-13 beneficiaries: bank lookup, masked number, save or save and create rule | met | |
| FR-14 to FR-17 rules: one per destination, priority, activate, pause, delete | note | Priority 1 to 100 and no Draft status (API). See README |
| FR-18 to FR-20 Run now review and result, skipped rules, split history | met | Preview is an estimate on the API's basis |
| FR-21 dashboard summary | met | |
| FR-22, FR-23 transactions, filters, detail, receipts, CSV and PDF statements | met | PDF is print to PDF |
| FR-24, FR-25 notification preferences, profile, settings | met | Only email is delivered by the API |
| FR-29 admin dashboard, sign in, reset, protected session | met | `/admin`, its own token; the API decides who is an admin |
| FR-30 totals, user search, eligibility, user detail | note | Split history is only visible through each salary payment (no admin split-run endpoint) |
| FR-31 salary transactions, wallets, recipients, linked rules, results | note | Checked with mock data only; live reply shapes are unconfirmed |
| FR-32 admin test pay-in | **not met** | Review only. The API has no admin pay-in, so nothing can be sent and there is no run history |
| FR-33 admin settings | met | Name, phone, password |
| Email sending, ledger, scheduler | out of scope | Backend work |

## Qualities

| Requirement | Status | Evidence |
|---|---|---|
| Faithful to the Figma, responsive | note | Built to the Figma at desktop and extended to tablet and phone. Deliberate accessibility changes are listed in the README |
| Loading, empty, error and success on every screen; network failures handled | met | Shared `ErrorState`, `EmptyState` and skeletons; checked by blocking the API in the browser |
| Clean reusable components, predictable state | met | `components/ui`, feature folders, TanStack Query |
| Forms validate clearly; rules cannot over-allocate | met | Zod schemas, field errors, rule form allocation check |
| WCAG 2.2 AA: keyboard, labels, contrast, visible focus | met | axe clean on all screens and dialogs, keyboard walk-through, contrast test |
| Sessions and tokens handled sensibly; no secrets; safe rendering | met | `src/lib/session.ts` (memory + sessionStorage, localStorage only with "remember me", cleared on sign-out and 401); React escapes content; no `dangerouslySetInnerHTML` |
| Good perceived performance and polish | met | Lazy routes and charts, skeletons, motion that respects reduced-motion |

## Deliverables

| Deliverable | Status | Where |
|---|---|---|
| Repository with README (setup, run, approach) | met | `README.md` |
| Live deployment on a free host, pointed at the API | **to do by you** | Follow `docs/DEPLOYMENT.md`, then put the URL in the README |
| Demo video, 3 to 5 minutes | **to do by you** | Follow `docs/DEMO-SCRIPT.md` |
| Tool-choice writeup | met | `docs/TOOL-CHOICES.md` |

## Final run before you submit

- [ ] `npm install`, `npm run lint`, `npm test`, `npm run build` all pass on a fresh clone
- [ ] Live URL works, deep links refresh correctly
- [ ] README has the live URL
- [ ] No `.env`, `COMMIT_MESSAGE.txt` or `docs/private/` in the repository (`git ls-files | grep -E "private|COMMIT_MESSAGE|\.env$"` prints nothing)
- [ ] Demo video link added to the README
