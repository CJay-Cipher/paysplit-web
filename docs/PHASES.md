# PaySplit Web: Delivery Phases

This is the build plan for the PaySplit **web app** (frontend only). It shows the order of work, what each phase delivers, how we know it is done, and the commit that goes with it.

- **Role:** Frontend Engineer (assessment, 2-day timebox)
- **Principle:** a smaller, polished, correct slice beats a large, rough one
- **Out of scope:** mobile app, backend, analytics section (a landing page was added later, see Fix 7, and the admin dashboard from Phase 13)
- **Region:** Nigeria (BVN/NIN) and, since Fix 10, Ghana, Kenya, South Africa, UK and US (passport or driver's licence).

## Status at a glance

| # | Phase | Status |
|---|-------|--------|
| 0 | Project setup and documentation | Done |
| 1 | Design system and core library | Done |
| 2 | Authentication and app shell | Done |
| 3 | KYC (Nigeria) | Done |
| 4 | Destinations: wallets and beneficiaries | Done |
| 5 | Split rules | Done |
| 6 | Dashboard and setup checklist | Done |
| 7 | Transactions, receipts and statements | Done |
| 8 | Settings and notifications | Done |
| 9 | Polish, accessibility and testing | Done |
| 10 | Documentation, deployment and demo | Done |
| 11 | PRD cross-check | Done |
| 12 | Motion and navigation polish | Done |
| - | Fixes and polish | Ongoing |
| 13 | Admin: access, shell and settings | Done |
| 14 | Admin: overview and salary payments | Done |
| 15 | Admin: Manage Users and pay review | Done |
| 16 | Admin: user details | Done |

## Stack (and why)

| Need | Choice | Reason |
|------|--------|--------|
| UI | React 19 + TypeScript (strict) | Most widely known, easy for others to join |
| Build | Vite | Fast dev loop, simple config |
| Server data | TanStack Query | Caching, loading and error states for free |
| Forms | React Hook Form + Zod | Clear validation, one schema for types and checks |
| Styling | Tailwind CSS v4 | Design tokens in one file, consistent spacing |
| Accessible parts | Radix UI primitives | Dialog, select, tabs, switch with correct keyboard and ARIA behaviour |
| Routing | React Router | Standard |
| Charts | Recharts | Cash-flow chart and partition donut |
| Tests | Vitest + Testing Library | Same toolchain as Vite |
| Hosting | Vercel | Free, SPA rewrite in `vercel.json` |

No state library beyond TanStack Query and React context. No UI kit beyond small Radix primitives. This keeps the codebase easy to read and to explain.

## Rules that apply to every phase

1. **Money** is stored and calculated as integer kobo. No floating-point arithmetic. Percentages allow up to 2 decimals.
2. **Dates** are shown in Lagos time (UTC+1).
3. **Every screen** has loading, empty, error and success states, and handles network failure.
4. **Responsive** at desktop (1440), tablet (about 820) and mobile (about 390): font sizes, padding and margins all adapt.
5. **Accessibility (WCAG 2.2 AA):** keyboard operable, labelled fields, visible focus, contrast of at least 4.5:1 for text.
6. **Security:** bearer token cleared on logout and on any 401, no `dangerouslySetInnerHTML`, no secrets in the repo.
7. **Check before commit:** `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` all pass.
8. **Figma is the reference, not a cage.** Where it fails accessibility or looks weak, we correct it and note why (see "Deliberate design corrections").

---

## Phase 0: Project setup and documentation (Done)

**Goal:** a clean project with tooling and written notes before any feature work.

**Delivers**
- Tooling on top of the `create-vite` scaffold: path alias, Tailwind v4, Vitest (jsdom), scripts.
- `vercel.json` (SPA rewrite), `.env.example` for the API base URL, `.gitignore`.
- Private working notes (kept in the git-ignored `docs/private/` folder): design tokens, screen inventory, API contract, PRD-vs-API differences. The public version of this lives in the README.

**Commit:** `chore: configure project tooling on top of the Vite scaffold`

## Phase 1: Design system and core library (Done)

**Goal:** the shared foundations every screen is built from.

**Delivers**
- Design tokens (colour, radius, shadow, type) with accessibility corrections.
- API client: typed errors, 20 s timeout, central 401 handling, Zod response checks.
- Money helpers (integer kobo) and Lagos-timezone date helpers.
- Session storage for the token (memory, plus session or local storage when "Remember" is ticked).
- UI kit: Button, Field, Input, Password input, Select, Modal (bottom sheet on phones), Segmented tabs, Switch, Badge, Card, Pagination, Toast, Skeleton, Empty and Error states.
- Tests: money maths and design-token contrast.

**Done when:** components are keyboard operable and tests pass.

**Commit:** `feat: add design tokens, core library and shared UI kit`

## Phase 2: Authentication and app shell (Done)

**Goal:** a person can create an account, sign in and move around the app.

**Delivers**
- Sign-up in three steps: details, 6-digit email code (with resend countdown), set password (with live rule checklist).
- Login with "Remember for 30 days", forgot and reset password (email, code, new password).
- Auth provider that restores the session and signs out on any 401.
- Route guards, top navigation (mobile menu), notification bell with unread dot, account menu, sign-out dialog.
- Welcome screen: Go to Dashboard or Continue to KYC.
- Tests: password rules.

**Not in Figma (designed to match):** set password, forgot and reset password.

**Commit:** `feat(auth): sign-up, login, password reset and app shell`

## Phase 3: KYC, Nigeria (Done)

**Goal:** a new user can get verified.

**Delivers**
- Stepper: Profile Basics (country, phone), Identity (BVN or NIN, 11 digits), Biometrics (selfie).
- Camera capture with upload fallback (PNG/JPG, max 2 MB).
- Handles the error cases the API defines (422, 429, 503, 409) and shows attempts remaining.
- International ID shown disabled with "Coming soon".
- "Identity Approved" modal.

**API note:** there is no OTP step in the API, so the "Verify BVN" OTP frame in Figma is skipped.

**Commit:** `feat(kyc): Nigeria KYC with profile, BVN/NIN and selfie steps`

---

## Phase 4: Destinations: wallets and beneficiaries (Done)

**Goal:** people can create and manage the places their salary is split into.

**Delivers**
- **Destinations page** with Wallets and Beneficiaries tabs.
- **Wallets:** list cards (tinted, progress to target), create and edit modal (name, category, optional target, accent colour, "No targeted amount"), delete, wallet detail page (balance, total allocated, moved back, goal progress, linked rule, history), **Move money** back to the salary account.
- **Beneficiaries:** table with search and All / Active / Paused filter, add and edit modal (bank, 10-digit account number, name resolved automatically on the 10th digit, category, narration), detail page with transfer history, delete.
- Empty states with a clear next action.

**API:** `wallets`, `wallets/accent-colors`, `wallets/{id}/move`, `wallets/activity`, `beneficiaries`, `beneficiaries/resolve`, `banks`, `categories`.

**Done when:** create, edit and delete work against the live API; invalid input and API errors (for example `INSUFFICIENT_BALANCE`) show clear messages; layouts hold at all three widths.

**Notes**
- Response shapes for wallets, beneficiaries and activity rows are not documented in the OpenAPI file. They are read through one tolerant layer (`normalize.ts`), so a wrong field name is a one-word fix in one file.
- "Create Rule" in the wallet and beneficiary forms opens `/split-rules?new=wallet|beneficiary&id=...`. Phase 5 handles that link.
- Beneficiary bank and account number cannot be edited (the API only allows category, narration and status).

**Commit:** `feat(destinations): wallets and beneficiaries management`

## Phase 5: Split rules (Done)

**Goal:** people can define how a salary is divided, and never over-allocate.

**Delivers**
- Split Rules page: baseline card (monthly salary, total allocated, remainder, segmented allocation bar), rules table with search and status filter.
- Create and edit modal: name, priority (1 to 100, lower runs first), destination (wallet or beneficiary), method (fixed amount or percentage), value.
- Pause, activate and delete a rule.
- **Validation:** fixed amounts in naira with up to 2 decimals; percentages 0 to 100 with up to 2 decimals; a live check that the new rule does not push the total above the salary (integer maths). The server errors are also handled: `ALLOCATION_EXCEEDS_SALARY`, `DESTINATION_HAS_RULE`, `DESTINATION_NOT_FOUND`, `INVALID_RULE_VALUE`.
- "Create rule" from the wallet and beneficiary modals.

**API:** `split-rules`, `split-rules/summary`.

**Done when:** an over-allocating rule cannot be saved and the message explains how much is left.

**Notes**
- The form waits for the salary baseline, existing rules, wallets and beneficiaries before it opens, so priority defaults and the over-allocation check are right from the first render.
- Destinations that already have a rule are disabled in the picker (the API would answer `DESTINATION_HAS_RULE`).
- Deep links: `/split-rules?new=wallet|beneficiary&id=...` (from "Create Rule") and `/split-rules?edit=<ruleId>` (from "Reconfigure Rule").
- Rule item fields are read through a tolerant layer (`rules/normalize.ts`) because response shapes are not in the OpenAPI document.

**Commit:** `feat(rules): split rule builder with allocation validation`

## Phase 6: Dashboard and setup checklist (Done)

**Goal:** the home screen, and a guided path for new users.

**Delivers**
- **Dashboard:** greeting and date, salary account balance (with hide or show), account details modal (number, bank, copy), stat cards (split allocation, total in wallets, expected next split run with fund status), cash-flow chart, salary partition donut, recent activity table, wallets list.
- **Run split now** (`split-runs`) with the API's error cases handled.
- **Onboarding:** progress banner ("Complete onboarding"), "Complete your account setup" modal, and the **Setup Checklist wizard**: Income, Wallets, Recipients, Rules, reusing the phase 4 and 5 forms.
- **Demo mode:** a "Simulate salary credit" button (shown only when `VITE_ENABLE_DEMO=true`) so the live deployment can be shown end to end. It needs KYC approved.
- Empty dashboard state for new users.

**API:** `dashboard/summary`, `dashboard/cash-flow`, `salary-account`, `setup/income`, `setup/progress`, `split-runs`, `salary-account/simulate-credit`.

**Done when:** a new user can go from sign-up to a populated dashboard without leaving the app.

**Notes**
- The "next steps" carousel is built from what the user has and has not set up (verify identity, add salary, first wallet, recipient, rule, unread notifications). It never auto-rotates.
- The cash-flow chart has a Chart / Table switch so every value is readable without hovering; chart colours are shared with the donut (wallets blue, beneficiaries purple).
- Transactions are read through `features/transactions/normalize.ts` (shape unverified); phase 7 builds the full ledger on the same hooks.

**Commit:** `feat(dashboard): dashboard, setup checklist and demo salary credit`

## Phase 7: Transactions, receipts and statements (Done)

**Goal:** a trustworthy record of everything that moved.

**Delivers**
- Transactions page: search, type and status filters, date range, pagination ("Showing 10 of N").
- Transaction details modal (amount, status, recipient, type, timestamp, settlement reference).
- **Receipt:** a print-friendly page (print or save as PDF from the browser), because the API only offers CSV.
- **Statement:** CSV export of the current filters (API limit: 5,000 rows).
- Split run history and detail.

**API:** `transactions`, `transactions/{id}`, `transactions/export`, `split-runs`.

**Notes**
- Split run history lives on the same page behind a "Transactions / Split runs" switch (`?view=runs`).
- The receipt route (`/transactions/:id/receipt`) sits outside the app shell so printing gives a clean page; print margins are set in `index.css`.
- Transaction and split-run objects are read through tolerant normalizers (shapes are not in the OpenAPI file).
- Fixed: money changes now also refresh transaction queries, so the dashboard's recent activity updates after a split.

**Commit:** `feat(transactions): history, details, receipts and CSV statement`

## Phase 8: Settings and notifications (Done)

**Goal:** account control and visibility of what happened.

**Delivers**
- **Profile and settings:** personal details (names locked after KYC), salary income source, profile photo, change password.
- **Notification preferences:** Push / SMS / Email tabs with toggles per event. Only email is delivered by the API today, and the UI says so.
- **Notifications page:** unread highlighting, mark one as read, mark all as read, empty state.

**Not in Figma (designed to match):** notifications view and the bell's behaviour.

**API:** `users/me/profile`, `PATCH users/me`, `users/me/notification-preferences`, `users/me/profile-image`, `auth/password/change`, `notifications`.

**Notes**
- Notification preferences are one table (events down, Email / Push / SMS across) instead of three tabs, so the whole picture is visible at once. Channels the API does not deliver are locked and marked "Coming soon" (hidden on phones to save space).
- A 401 from "change password" means a wrong current password, so it no longer signs the user out (`keepSessionOn401`).
- `/settings#income` and `/settings#notifications` scroll to their section; the header avatar shows the uploaded photo.
- The old `ComingSoon` placeholder page is removed (nothing uses it any more).

**Commit:** `feat(settings): profile, preferences and notifications`

## Phase 9: Polish, accessibility and testing (Done)

**Goal:** make the slice feel finished and prove it works.

**Delivers**
- Responsive review of every screen at 1440, 820 and 390 widths against Figma.
- Accessibility pass: keyboard-only walk-through, focus order, screen-reader labels, automated check with axe.
- Network failure and slow-connection behaviour reviewed everywhere.
- Performance: route-level code splitting, skeletons that match the final layout, no layout jump.
- Tests for the main flows (forms, rule validation, money maths, API error mapping).

**Done when:** no console errors, lint and tests pass, and there is no horizontal scroll on mobile.

**What the pass found and fixed**
- An axe scan of every page, the main modals and the public pages now reports zero violations (wcag2a, wcag2aa, wcag21, wcag22aa and best-practice rules).
- Fixed: tab triggers pointing at panels that do not exist, accessible names that did not contain their visible text, low contrast on the wallet card link, skipped heading levels, a missing page heading on KYC, and a missing landmark on the receipt page.
- Focus rings were invisible on inputs and selects (the `outline-none` plus `outline-2` combination never draws in Tailwind 4). They now show.
- Closing a dialog now returns focus to the button that opened it.
- The Recharts library (the heaviest dependency) loads only when the dashboard charts are needed, behind a skeleton.
- Every page shows a retry state when the network fails, with no horizontal scroll.
- New tests: change password (mismatch, same password, wrong current password keeps the session, request payload) and salary form (validation, API error, payload in kobo).

**Planned commit:** `chore: responsive, accessibility and test polish`

## Phase 10: Documentation, deployment and demo (Done)

**Goal:** make it easy to run, review and show.

**Delivers**
- **README:** setup, scripts, environment variables, project structure, approach overview.
- **Tool-choice writeup** (required): framework, libraries and tools, and why.
- **Deploy** to Vercel pointing at the provided API, with the demo flag set.
- **Demo video script** (3 to 5 minutes): sign-up, KYC, setup, split, dashboard, history, receipt.
- Final checklist against the role brief.

**Planned commit:** `docs: README, tool-choice writeup and deployment notes`

## Phase 11: PRD cross-check (Done)

**Goal:** go back to the original PRD and scope and close the frontend gaps.

**Delivers**
- **PDF statement:** print-friendly page for the filtered transactions (totals count successful rows only).
- **Verification:** all seven statuses mapped (`features/kyc/status.ts`), status card with the next step, a pending panel, and `KycNotice` on rules, destinations, wallet move and Run now.
- **Run now:** review of what will run and what would be skipped, then the result per rule. Split status uses the PRD words (Successful, Partially completed, Failed, Pending); skipped rules show requested and available amounts when the API sends them.
- **Dashboard:** "Expected" wording and an "Awaiting salary" state, salary received for the chosen period, share salary account details.
- **Wallets:** "Move to Salary Account" with a review step; pending amount when the API sends it.
- **Login:** removed the decorative preview card on large screens.
- README "Where the API and the PRD differ" table.

**Planned commit:** `feat: close PRD gaps (PDF statement, KYC states and notices, Run now preview, move to salary account)`

## Phase 12: Motion and navigation polish (Done)

**Delivers**
- **Segmented tabs:** one white pill slides under the selected tab (positioned directly on the DOM, so switching does not re-render for it). Content that changes with a tab fades in (`.tab-enter`): Destinations, Transactions views, Cash Flow chart or table, KYC steps.
- **NudgeCarousel:** the next or previous step slides in from the matching side; the dots animate their width.
- **Mobile menu:** a side panel that slides in from the right over a dimmed page (`MobileNav.tsx`), built on the dialog primitive for focus trap, Escape and focus return. Shows the person, the main links with icons, notifications with unread count, profile and settings, and sign out. Closes on link tap, backdrop tap, Escape, or when the window grows to the desktop layout.
- Tests for Segmented and MobileNav; test setup stubs `matchMedia`.
- All motion is switched off by the global reduced-motion rule.

**Planned commit:** `feat: sliding tab indicator, tab and carousel transitions, side menu drawer`

## Fixes and polish (after the phases)

The planned phases are done. Later changes are numbered in the order they were made.

**Fix 1. Dropdowns (Done)**
- **Bank picker:** the highlighted bank stays in view with arrow keys, the scrollbar no longer closes the list, Escape closes the list before the dialog, typing after a choice starts a new search, and the chevron opens and closes it.
- **Select:** clearing a value clears what is shown (switching a rule between wallet and beneficiary), options that are still loading show the placeholder, and long lists show a scrollbar.

**Planned commit:** `fix(ui): repair the bank picker and select dropdowns`

**Fix 2. Account panel and dialog backdrop (Done)**
- The avatar opens the account panel from the Figma, top-right on larger screens and a bottom sheet on phones: name, tier, account number (copy and share), account name, bank, then Log Out and View Profile. It replaces the small dropdown menu; notification settings are under View Profile.
- The sign-out question uses the same top-right position.
- Dialogs and the phone menu sit on the Figma backdrop: the page blurred under 40% black.
- Focus returns to the right button when one dialog replaces another.
- Removed the unused dropdown-menu package.

**Planned commit:** `feat(ui): account panel and dialog backdrop from the design`

**Fix 3. Verification page layout (Done)**
- Figma layout: one card with the step list on the left and the form on the right, with **Previous** and **Skip for now** above the form and a full-width main button.
- On phones and tablets the three steps sit in one row, so the page no longer scrolls sideways.
- With no camera, **Upload a selfie** becomes the main button.
- The phone field is properly labelled and linked to its error.
- Breadcrumbs sit under the page title on all pages.
- The approval pop-up opens with focus on Continue; "1 attempt remaining" reads correctly.

**Planned commit:** `fix(kyc): match the design layout and work on phones`

**Fix 4. Richer verification screen (Done, sample of the new look, light theme)**
- The form card is the only raised surface; the steps sit in a narrow, plain column beside it (a compact row on phones and tablets).
- Steps go in order: a later step is locked until the earlier ones are done, and finished steps can be revisited.
- Back and Skip for now share a row above the step, as in the design; the main button closes the form.
- Slimmer side margins on every page so content is not squeezed.
- A tinted status block with an icon for each state, a clearer ID choice, a digit counter and a smaller camera stage.

**Planned commit:** `style(kyc): focused, responsive verification screen`

**Fix 5. Sign-in screens (Done)**
- Kept dark, as in the design. The card follows the design: logo, centred title, full-width button, footer link under it.
- The background stays in place between screens while the card lifts in; forgot-password steps slide.
- The welcome screen matches the design: success tick, two step cards and two buttons (no button nested inside a link).

**Planned commit:** `style(auth): smoother sign-in screens`

**Fix 6. Dashboard in the design's layout (Done)**
- Dark band with the greeting, the next-step card, Export and Create Wallet, lined up with the cards below.
- Balance sits beside three summary cards that open the pages behind their numbers.
- Cash flow draws wallets above zero and beneficiaries below it, in the design's blue and black.
- Partition card links to the rules and to each destination list; wallet rows take each wallet's colour.

**Planned commit:** `style(dashboard): follow the design layout`

**Fix 7. Landing page, sign-in modals and phone navigation (Done)**
- New landing page at `/` for signed-out visitors: a one-screen hero with a picture of a payday split and a short load sequence, then how it works, a feature grid, common questions and a closing call to action.
- Sign-in screens open as modals over the landing page, with a step indicator and a close button.
- A new account now reaches the welcome screen instead of jumping to the dashboard.
- Phones get a bottom tab bar in place of the slide-out menu; Transactions and wallet actions are more compact.
- Each landing card animates its own drawing when reached, section headings ease in once, and one question opens at a time.
- Shorter transitions across the app; the sign-in modal opens without the pause lazy loading added.
- The landing header stays on screen: clear at the top, then see-through glass, dark over the hero and light below it.
- The welcome now opens over the new account's own dashboard, using the app's dialog (a bottom sheet on phones).
- Smaller logo, especially on phones.
- Someone returning with setup unfinished gets their own "welcome back" (once per sign-in): progress, what is missing and the next step.

**Planned commits:** `feat(landing): landing page with sign-in modals`, `style(app): tab bar and tighter phone layouts`

**Fix 8. Dashboard polish, dropdowns and logo (Done)**
- Smaller type, controls, cards and donut on phones; recent activity rows take two lines there.
- Cash flow: the total is labelled, and on phones the date range and the Chart/Table toggle each take a full row.
- The dropdown is rebuilt on a popover: it closes on a second tap, a tap outside only closes it, and it no longer shuts when a phone's keyboard or address bar resizes the page. The arrow turns as it opens.
- Wallets card takes its own height and ends with "New wallet".
- The logo is now `public/logo.svg`, also the tab icon.

**Fix 9. The other app pages on phones, and loading states (Done)**
- Smaller headings, buttons and fields on phones; filter toggles fill the row; transaction filters share one pill style.
- Activity lists take two lines a row on phones, and the whole row opens a transaction.
- Smaller wallet, figure and profile cards; the statement table drops its status column on phones (kept in print).
- Loading skeletons follow the shape of what replaces them. A list or chart that is refreshing shows a spinner; so does the bank field while banks load.
- Wallet and recipient history also reads `signedAmount`, as transactions do.

**Fix 10. International KYC (Done)**
Country list from `GET /kyc/countries` with a built-in copy as fallback, phone rule and dial code per country, document upload to `POST /kyc/identity/international`, large photos scaled to 2 MB, KYC screens tightened on phones. Run split summary stacks on phones.

**Fix 11. KYC polish (Done)**
Narrow centred two-column layout, card with header and footer strips, white verification status card with a solid shield (`SecureShield`) and one bar per check, solid green ticks, loading skeleton shaped like the page.

**Fix 12. Settings polish (Done)**
Matches the Figma "Profile & Setting" columns: profile card, account details and wallets on the left (side by side on tablets); personal details, salary income, notifications and security on the right. The profile card has a light blue tint, name and tier, account ID with copy, member since and a full-width photo button. Security shows the last-updated date, with the password form folded behind "Change password". Wallet rows are tinted with their colour. The "Here to help" card is left out: the app has no support channel to link to.

**Fix 13. Transactions (Done)**
Follows the Figma frame: history in a grey tray with the heading, search and type tabs; columns for reference, destination, category, date, status and amount (blue to your wallets, red to people, green coming in); whole rows open a details panel at the top right. Status and date filters fold behind a "Filters" button, and split runs use the same tray. On phones the tray is dropped so rows run edge to edge. Fixed an older bug where any list with a search box jumped back to page 1 just after you changed page. The CSV and PDF statement exports share one "Export" button, beside the title on phones.

**Fix 14. Header search (Done)**
The search icon from the design, beside the bell (also Ctrl/⌘ K). It finds pages, transactions, wallets, beneficiaries and split rules; a transaction opens its details in place.

**Fix 15. Header (Done)**
Shorter header on phones (56px), the profile button is a clean circle below desktop width and a named pill with a chevron on desktop, and the active nav underline sits a little lower.

**Fix 16. Destinations list (Done)**
Follows the Figma "My Wallet" frames: one panel with the tabs and add button, tinted wallet cards with a category icon and striped goal bar, and wallet activity and beneficiaries in the same table tray as Transactions. A wallet activity row opens the transaction details.

**Fix 17. Wallet and recipient pages (Done)**
Follow the Figma frames: back arrow and name inside the panel, pale blue figure tiles with the goal bar, a linked rule row, and the history table. The recipient page puts its details beside the history on wide screens and above it on smaller ones.

**Fix 18. Destination dialogs (Done)**
The create wallet and add recipient dialogs follow the Figma layout: centred title, fields in two columns, and two equal buttons under a divider (stacked on phones). Amounts and status pills are also smaller on phones across the activity lists.

**Fix 19. Split rules (Done)**
Follows the Figma "Split Rules" frames: one panel with the salary card (a coloured slice per active rule) and the rules table in the shared tray. Pause and activate are now buttons in the row. The create dialog uses the design's destination cards and a full-width "Activate Split Rule" button.

**Fix 20. Notifications (Done)**
The design has no frame for this page, so it follows the others: one panel with the list in the shared tray, the All / Unread filter and "Mark all as read" in its header, and tighter rows on phones. Behaviour is unchanged.

**Fix 21. KYC failures and limits (Done)**
Server codes such as `IDENTITY_NOT_FOUND` are shown as sentences, in one place above the field. A used-up daily limit says so (with the retry time when the API sends one, holding the button until then) in place of "wait a bit". The status is read again after a failed try and when you return to the tab. The ID field placeholder no longer looks like a typed number.

**Fix 22. Recipient lookup errors (Done)**
The add-recipient dialog now says why the account name lookup failed (identity not verified yet, no such account, a bank it cannot look up, or the service being unavailable), with "Try again" where retrying can help. Until you are verified the dialog shows a locked screen with a way to verification in place of the form, and the Recipients tab no longer says you can save recipients before verifying: the API refuses the lookup until then.

**Fix 23. Forms locked until verified (Done)**
The API refuses recipient lookups and split rules until you are verified, so those dialogs, and move money, run split and the demo credit, now show a short screen with a way to verification instead of a form that would fail. Paused rules cannot be activated and the wallet form drops "Save and add rule". Notices are worded more plainly, the rule dialog is shorter on phones, field hints are smaller and sample placeholders start with "e.g.".

**Fix 24. Phone navigation (Done)**
The side menu is back on small screens, opened from a button in the logo's place and sliding in from the left, with a "Verify identity" entry until you are verified. The bottom tab bar stays, with shorter names (Home, History, Wallets, Rules). Split Rules has a split icon in place of the percent sign.

**Fix 25. Setup dialog and sign-in logo (Done)**
Each step of "Complete your account setup" has the design's line of text under it, a solid action button or a "Done" pill, and wording that follows where verification stands. The sign-in cards use the black logo and have more side padding. Text in fields is the same size as the labels (on phones typed text stays 16px so iOS does not zoom).

**Fix 26. Dashboard banner and next steps (Done)**
The dark banner runs edge to edge under the header at every width, with its contents still in line with the cards. The next-step card can be swiped on touch screens.

**Fix 27. Dialog title and close button stay put (Done)**
A dialog's title and close button are now fixed at the top and only the content under them scrolls, with a thin line once it has scrolled. Before, content slid underneath the floating button. The account panel's header behaves the same on short screens.

**Fix 28. No keyboard on opening a dialog (Done)**
On touch screens, dialogs and the password panel no longer jump into a text field, so the phone keyboard stays shut until a field is tapped. With a mouse or keyboard the first field is still focused. Search still opens ready to type.

**Fix 29. Dashboard banner and balance card (Done)**
The banner's text, buttons and next-step card now share the left and right edges of the cards below (they sat about 15px further in). The salary balance is on its own card: the figure with hide, the bank and masked number with a copy button (copies the full number), "Run split now" and "Account details", and the demo credit button in the corner.

**Fix 30. Next-step cards as a deck (Done)**
The waiting cards fan out to the right of the front one, each tilted a little. Pull the front card by finger, pen or mouse and it tilts with you while the card behind straightens and shows the next step; let go far enough and it is thrown off, otherwise it springs back. The arrows and dots play the same throw. A drag that starts on the card's link does not open it.

**Fix 31. Floating bottom menu (Done)**
The phone menu (customer and admin) is a shorter pill held off the bottom and sides.

**Fix 32. Sign-in screens (Done)**
Every box shows a sample or a short hint of what to type. The links between the two sign-ins now read "Sign in as admin" and "Sign in as user". The admin sign-in and password screens sit straight on the page, with no card behind them.

**Fix 33. Recent activity heading (Done)**
Between 1024 and 1279 wide its search and filter drop under the heading, so the heading stays on one line.

**Fix 34. Setup flow redesign (Done)**
- **Banner:** "Finish your setup", a small progress ring and one line saying what comes next.
- **Checklist dialog ("Complete your setup"):** a progress summary, then the three steps on a line with the current one highlighted and its button under the words; the salary, wallets, recipients and rules already added are ticked off.
- **Step screens ("Set up your splits"):** labelled step markers at every width, tidy lists with loading, empty and retry states, and Back and Next pinned to the foot of the dialog.
- The progress ring and its percentage fill up when a dialog opens (not when reduced motion is on).
- The greeting dialogs no longer open with their main button looking selected.
- A finished step keeps its own icon, filled in, in place of a tick, joined by a darker green line.
- **Verify-first notice:** inside setup it is a note in the step, not a second dialog on top. Where it is a dialog of its own (move money, run split, demo credit, new rule or recipient) it is now small and compact.

**Fix 35. KYC page (Done)**
- The step column is wider on desktop, and a finished step keeps its own icon, filled in.
- On phones the steps are "Profile", "Identity" and "Selfie", so none of them wraps, and the region card reads "Nigeria ID".
- The "no attempts left" notice has an icon and a title, and its date and time stay together. A camera problem and "already verified" use the same kind of notice.
- The encrypted-connection line under the form is quieter, and the progress bars show only where the steps sit beside the form.

**Fix 36. Removing a profile photo asks first (Done)**
It used to delete on one tap with no way back.

**Fix 37. Shorter top bar (Done)**
52px on phones and 56px from tablet width (customer and admin).

**Fix 38. Nothing sticks out of its card or the screen (Done)**
- Page numbers become "Page 5 of 235" between two arrows on phones.
- The white panel at the foot of the History card follows the card's round corners, with no stray line.
- Very large balances and long names no longer widen the wallet cards or the recipient page.
- The dashboard's activity table cuts long names short and shows References from 1280 wide.

**Fix 39. Small leftovers (Done)**
A lone next-step message no longer has cards stacked behind it. With no verification attempts left, the KYC status card says so instead of asking you to try again. The demo script and README match the app, and the README has the live address.

**Fix 40. Messages drop in from the top (Done)**
Toasts show just under the top bar instead of at the foot of the screen.

**Fix 41. Rules show where the money goes (Done)**
The live API nests a rule's wallet or recipient under `destination`, which the app did not read. The rules table and split preview showed "Wallet" or "Beneficiary" instead of the name, Edit lost the chosen destination, and a second rule could be added for one that already had a rule. Found by testing on the live account.

**Fix 42. More of the live replies are read (Done)**
Found by running a salary and two splits on the live account. Split runs show the amount split, and a run with skipped rules no longer counts as successful. Transfer details show the recipient's bank and account, and a salary shows who paid it. Wallet pages show the totals allocated and moved back. Fund status reads "available". The salary message says when the split ran, the split result appears without a second request, and the chart no longer marks payments to recipients as negative money.

**Fix 43. The run status badge stays in its panel (Done)**
In the split run dialog, "Partially completed" was wider than a quarter of the summary and stuck out on the right. The four columns now take the width of their content. Checked at 320, 390, 640, 768 and 1440.

**Fix 44. Admin: Review salary, spinner centred (Done)**
The API has no admin pay-in, so the button that said "Pay salary" now says "Review salary", which is what it does: it shows eligibility, the salary account and the active split rules. The spinner shown while an admin page loads now sits in the middle of the screen instead of near the top. The admin logo link is named by the words it shows. Checked with mock data.

**Fix 45. Cash flow table columns (Done)**
In the dashboard's table view, the Wallets and Beneficiaries headings and figures are centred in two columns of the same width. The table's scrolling area can now be reached with the keyboard. Checked with mock data at 320, 390, 768 and 1440.

**Fix 46. Tighter transaction details (Done)**
The dialog had a grey frame around a bordered card and wide padding on every side. It is now one card with less space around the title, rows and button, so more fits on a phone. The admin's copy of the dialog matches. Other dialogs are unchanged. Checked with mock data at 320, 390, 768 and 1440.

**Fix 47. Split runs skeleton (Done)**
While loading, the Split runs table showed a list with round avatars. It now has the table's own headings and five columns, and stacked rows on phones, so nothing jumps when the runs arrive. Checked with mock data at 320, 390, 768 and 1440.

**Fix 48. Admin table skeletons (Done)**
The five admin tables (users, recent users, salary payments, split rules, recipients) loaded as the same list with avatars. Each now loads with its own headings, columns and phone rows. Checked with mock data at 390, 768 and 1440.

**Fix 49. No false error while a rule saves (Done)**
Just before the rule dialog closed, it could show "This destination already has a rule" (or an over-allocation warning) about the rule being saved: the rules and totals reload first, and the form checked itself against them. The form now keeps the figures it had until the save ends.

**Fix 50. Steady figures while money moves (Done)**
"Move to Salary Account" and "Run split now?" had the same flash: just before closing they reloaded and showed the new balance as if it were the starting one (a negative "balance after", or rules marked as skipped). Both now keep the figures that were confirmed.

**Fix 51. No "couldn't load" after a delete (Done)**
Deleting a wallet or recipient could show "We couldn't load this wallet" (or recipient) just before returning to the list, because the page asked for the deleted item again. It is no longer asked for.

## Phase 13: Admin access, shell and settings (Done)

The admin dashboard was added to the scope here (PRD FR-29 to FR-33). It follows the Figma layout, drawn with the web app's components.

**Delivers** (FR-29, FR-33)
- `/admin`, loaded as its own bundle, with its own session: a separate token, so an admin and a customer never share one.
- Sign in (with "Remember for 30 days"), forgot password and reset. The server refuses customer accounts, and a 401 or 403 on any admin request ends the admin session and says why.
- Header links on wide screens; side menu and tab bar on phones; account panel and sign out.
- Settings: profile card, personal details (email read-only, the server's phone refusal shown on the field) and password change.
- A quiet "Admin sign in" link on the customer sign-in card and in the landing page footer.
- Found on the way: a password change returns a new token and revokes the old ones. The app now keeps the new one, for customers too.

**Differences from the design:** no notification bell (the API has no admin notifications) and one phone field rather than a country-code list.

**Commit:** `feat(admin): sign-in, protected shell and settings`

## Phase 14: Admin overview and salary payments (Done)

**Delivers** (FR-30 totals, FR-31 salary transactions)
- Overview as the design has it: greeting, four figures that open the list behind them, then Recent Users and Recent Salary Payments, each with search.
- Salary payments ledger: search, status and date filters, pages, and a link-in filter for one user.
- Payment details with the pay ID and provider reference (both copyable), the salary account masked, and what each split rule did when the API sends it.
- Printable receipt for a payment.

**Differences from the design:** no row checkboxes (there is nothing to do with a selection), and amounts have no minus sign, since a salary is money paid in.

**Commit:** `feat(admin): overview and salary payments`

---

## Phase 15: Admin Manage Users and pay review (Done)

**Delivers** (FR-30 user list and eligibility, FR-32 review only)
- Totals that double as filters, then every user: search by name or email, All / Verified / Unverified, pages. The search, filter and page stay in the address, so going back keeps your place.
- Table columns drop out as the screen narrows; phones get one card per person.
- Pay salary is offered only to eligible users. Everyone else shows "Not eligible" and the reason.
- Review salary dialog: salary account, expected amount, pay day and the active split rules in the order they run.
- Header search (icon or Ctrl/⌘ K) for users and admin pages. The customer search now shares its dialog.

**Not possible with this API:** an admin cannot send a salary (no admin pay-in endpoint) and there is no admin split-run history. The dialog says so and pretends nothing.

**Commit:** `feat(admin): manage users and salary review`

---

## Phase 16: Admin user details (Done)

**Delivers** (FR-30 user detail, FR-31 wallets, beneficiaries and linked rules)
- Header with verification, country and join date, Pay salary (or why not), and four figures that open the tab behind each.
- Transactions: search, All / Wallet / Beneficiary / Salary, pages, and details with the provider reference.
- Split: all rules with search and status, and a link to that person's salary payments, where each split result is shown.
- Wallets: balances, targets and the linked rule, then all wallet activity (All / Money in / Money out).
- Beneficiary: masked accounts, status, next split, and details with the linked rule.
- Profile & Verification: salary account, masked phone and ID numbers, and the identity checklist.

**Differences from the design:** no row checkboxes and no delete on recipients (the API gives an admin no such action). The figures are counted from the person's lists, so they always agree with the tabs.

**Commit:** `feat(admin): user details`

---

## Deliberate design corrections to Figma

| Figma | Problem | What we use |
|-------|---------|-------------|
| White text on `#33A7F5` buttons | Contrast 2.63:1 (needs 4.5:1) | Buttons use `#0a7ac5` (4.56:1) and links `#0b6cb0`; `#33A7F5` stays for icons, progress, glows and the logo |
| Grey helper text | Too light on white | `#626a78` |
| Status colours on tinted pills | Too light | Darker ink colours for success, danger, warning |
| Desktop only (1440) | No tablet or mobile layouts | Derived tablet and mobile layouts in the same style |
| Nav label "Destination" or "My Wallet" | Inconsistent | "Destinations" |

## Where the API and PRD differ (we follow the API)

- Password is set after email verification, not at registration.
- Rule status is only active or paused (no draft). Priority is 1 to 100.
- Percentage rules apply to the current balance when a split is run.
- Only a CSV statement exists, so receipts are a print-friendly page.
- Admins cannot send a salary or list split runs (no endpoints). The screens say so.

## How each phase is delivered

1. Build and check locally: typecheck, lint, tests, build.
2. Make the changes directly in the repository and provide the commit message.
3. Commit and push.
4. Update the status table at the top of this file.
