# PaySplit Web: Figma and API notes

Working notes gathered before the build. Scope: the user-facing web app only (no admin, no landing page, no mobile).

## 1. Scope (Figma, "Web App design" page, "User Flow" group)

| Section | Frames |
| --- | --- |
| Authentication | Login modal, Create account modal, "Please check your email" 6-digit code modal, "Welcome to PaySplit" modal (Go to Dashboard / Continue to KYC). Backdrop is the dark landing hero (gradient #000000 to #121212, radial #33A7F5 glow). |
| KYC ("Complete KYC") | Step 1 Profile Basics (country, +234 phone). Step 2 Select Verification Region (Nigeria BVN/NIN tabs, or International ID upload). Step 3 Biometric Liveness (camera, "Take shot"). "Identity Approved" modal. A "Verify BVN" OTP frame exists at 10% opacity (unused, the API has no OTP step). |
| Setup Checklist | "Configure your Salary Partitions" modal, 4 steps: Income, Wallets, Recipients, Rules. The "Link Account" step is greyed out in Figma and is out of scope. |
| Dashboard | Full state, empty state (N0.0, "Complete Onboarding" banner, no wallet, no activity), account-details modal, sign-out modal, "Complete your account setup" modal (34% donut). |
| Transactions | History table with All/Wallet/Beneficiary tabs, search, pagination, "Export Statement CSV", Transaction Details modal (Export). |
| My Wallet ("Destinations") | Wallets overview (coloured wallet cards plus All Wallet Activity), Create New Wallet modal, Wallet detail (stats, linked rule, history), Beneficiaries list, Add Recipient/Beneficiary modal, Beneficiary detail. |
| Split Rules | Rules page (baseline card with allocation bar, table with All/Active/Paused tabs, search), Create Split Rule modal. |
| Profile & Setting | Profile card, account details, wallets list, personal details, salary income source, notifications toggles, security (change password). |

Not designed in Figma, so I will design them in the same style: set-password step, forgot/reset password, notifications panel (bell), receipt layout, move-to-salary modal, edit wallet/rule/beneficiary modals, loading, error and empty states.

Nav labels in the frames: Dashboard, Transactions, Destination (some frames say "My Wallet"), Split Rules. Right side: search icon, bell icon, avatar pill ("Paul").

## 2. Design tokens (style guide page)

Colours
- Black #000000, White #F7F7F7, White #FBFBFB (page bg in frames is #FBFDFF), Surface #FFFFFF
- Red #FF383C, Green #34C759, Orange #FF9538
- Gray: 850 #323232, 800 #414141, 700 #5F5F5F, 600 #7C7C7C, 500 #9A9A9A, 400 #AEAEAE, 300 #C2C2C2, 200 #D7D7D7, 150 #E1E1E1, 100 #EBEBEB, 50 #F5F5F5
- Primary blue: 850 #0F324A, 800 #144362, 700 #1F6493, 600 #2986C4, 500 #33A7F5 (main), 400 #5CB9F7, 300 #85CAF9, 200 #ADDCFB, 150 #C2E5FC, 100 #D6EDFD, 50 #EBF6FE
- Other seen values: border #E4E4E4, panel #F9F9F9, text slate #727A90 / #464646

Type
- UI font: Inter (nav 14/100% regular, headings Inter 600; style guide H1 48/58). Modals use DM Sans. Style guide swatch labels use Geist (not used in the UI).
- Page title about 24 to 28 px semi-bold, body 14 px, small 12 px.

Shape
- Page container 1440 wide (content about 1400 inside 20 px gutters), card radius 32 (panels) and 20 to 24 (modals), inputs radius about 12, buttons radius about 12.
- Modals: login 540 wide (radius 20, shadow xl), create modals 678 wide, details modal 480 wide, small confirm modal 400 wide, onboarding modal 420 wide.
- Buttons: Primary (solid #33A7F5, white text, arrow icon variants), Hover/Pressed, Inactive (tint), Outline, Text link. Large and small sizes.

Breakpoints: Figma only has 1440 desktop frames for the web app. Tablet and mobile layouts are mine to derive from the same tokens (mobile app page exists but is out of scope).

## 3. API contract (OpenAPI at /docs-json, base `https://paysplit-be-dev-14573850302.europe-west1.run.app`)

Conventions
- Prefix `/api/v1`. Bearer JWT. No refresh token. `rememberMe: true` gives a 30-day token. Logout revokes all tokens.
- Errors are NestJS style: `{ message: string | string[], error, statusCode }`, plus a machine `code` on business errors (for example ACCOUNT_SETUP_INCOMPLETE, DESTINATION_HAS_RULE).
- Money is integer kobo everywhere. Percentages have up to 2 decimals.
- Pagination: `page` (min 1) and `limit` (1 to 100, default 10).
- CORS is open (cross-origin calls with an Authorization header succeed from another origin). No proxy needed.
- Public (no auth): health, kyc/countries, categories. Everything else needs a token.

Flows
1. Signup: POST auth/signup (firstName, lastName, email) -> POST auth/email/verify (email, code) returns a short-lived `setupToken` -> POST auth/password/set (Bearer setupToken; password, confirmPassword) returns access token plus `onboarding`. POST auth/email/resend returns `resendAvailableInSeconds`.
2. Login: POST auth/login returns token, user, onboarding. 401 with `code: ACCOUNT_SETUP_INCOMPLETE` if signup was never finished. GET auth/me for session restore.
3. KYC: GET kyc/status (stepper, currentStep, attempts) -> PUT kyc/profile (countryCode NG/GH/KE/ZA/GB/US, phoneNumber) -> POST kyc/identity/nigeria (method bvn|nin, idNumber 11 digits; 422 with code, 429 daily limit, 503 provider) -> POST kyc/liveness (multipart `selfie`, PNG/JPG, 2 MB max; 409 identity step not done; 422 no face, not live, mismatch). International: POST kyc/identity/international (multipart documentType passport|drivers_license, front, back).
4. Salary account: GET salary-account (status not_issued|pending|active|failed|closed, account numbers null until active, `actionRequired: add_bvn_or_nin`). POST salary-account/identity to fix it.
5. Setup: GET/PUT setup/income (employerName max 120, monthlyAmount kobo, paydayDay 1 to 31) returns `{ income, onboarding }`. GET setup/progress (`setupChecklist`, `progress.percent`).
6. Wallets: GET wallets, POST wallets (name max 60, categoryId uuid, accentColor green|orange|purple|blue|red|yellow|teal|pink, targetAmount kobo or null), GET wallets/accent-colors, GET wallets/{id}, PATCH, DELETE (409 if not empty), GET wallets/{id}/transactions, GET wallets/activity (direction all|in|out, search), POST wallets/{id}/move (amount kobo; 422 INSUFFICIENT_BALANCE).
7. Beneficiaries: GET banks (`[{code,name}]`, 503 BANK_LOOKUP_UNAVAILABLE), POST beneficiaries/resolve (bankCode, accountNumber 10 digits, call on the 10th digit; 422 ACCOUNT_NOT_FOUND|UNKNOWN_BANK) returns `{bankCode, bankName, accountNumber, accountName}`, POST beneficiaries (bankCode, accountNumber, categoryId, narration max 100), GET list (status all|active|paused, search), GET/PATCH/DELETE {id}, GET {id}/transactions.
8. Split rules: GET split-rules/summary (baseline, total allocated, remainder, allocation bar), GET split-rules (status, search), POST (name max 80, priority 1 to 100 lower first, destinationType wallet|beneficiary, walletId|beneficiaryId, method fixed|percentage, value, status) returns `{ rule, onboarding }`; 409 DESTINATION_HAS_RULE; 422 ALLOCATION_EXCEEDS_SALARY | DESTINATION_NOT_FOUND | INVALID_RULE_VALUE; GET/PATCH/DELETE {id} (send method and value together when changing the allocation).
9. Run now: POST split-runs (409 SALARY_ACCOUNT_NOT_ACTIVE; 422 NO_ACTIVE_RULES | NOTHING_TO_SPLIT), GET split-runs, GET split-runs/{id} (transactions plus skipped rules).
10. Transactions: GET transactions (type all|wallet|beneficiary|salary, direction all|in|out, status pending|success|failed|reversed, search, from, to as YYYY-MM-DD in Lagos time; `signedAmount` negative when money leaves), GET transactions/export (CSV, same filters, 5,000 rows max), GET transactions/{id} (details/receipt).
11. Dashboard: GET dashboard/summary, GET dashboard/cash-flow (from, to; monthly buckets, daily for up to 62 days).
12. Notifications: GET notifications (unreadOnly, page, limit; includes `unreadCount`), POST notifications/{id}/read, POST notifications/read-all.
13. Profile: GET users/me/profile, PATCH users/me (names locked after KYC approval), GET/PUT users/me/notification-preferences (push/sms/email each with salaryReceived, splitCompleted, transferUpdates, accountUpdates; only email delivers today), PUT/DELETE users/me/profile-image (PNG/JPG/WebP, 5 MB), POST auth/password/change, forgot, verify-code, reset.
14. Demo: POST salary-account/simulate-credit (amount kobo, senderName, narration). Dev only: 403 SIMULATION_DISABLED or KYC_REQUIRED.

## 4. Differences between PRD and API (follow the API)

- Password is set after email verification, not at registration.
- Rule status is active or paused only (no draft). Priority is 1 to 100 (PRD said 1 to 10).
- Percentage rules apply to the current salary balance on Run Now (PRD said the original salary).
- Only a CSV statement endpoint exists. PDF receipts will be a print-friendly page built from transaction detail.
- Wallet move-back is supported (`/wallets/{id}/move`).
- Notification channels: email only is delivered.

## 5. Still unverified (needs a logged-in test user)

Response shapes for every authenticated endpoint are undocumented in OpenAPI (request bodies only). Plan: write permissive Zod schemas, verify them against live responses, and log any mismatch in dev.
