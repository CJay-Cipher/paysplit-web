# PaySplit Web

The web app for **PaySplit**, a fintech product that automatically splits a user's salary into wallets (savings) and beneficiaries (transfers to other people) using rules the user defines.

This repository is the **PaySplit web app**: the customer app and, under `/admin`, the admin dashboard. It is built against the provided PaySplit API and Figma design. The mobile app, analytics section and backend are out of scope.

- **Live app:** https://paysplit-web-app.vercel.app
- **Repository:** https://github.com/CJay-Cipher/paysplit-web
- **Demo video:** https://drive.google.com/file/d/19WU_rk-WkfpIyGU26iA3qeJlVtzDVYHi/view?usp=sharing
- **API used:** the provided dev sandbox (`https://paysplit-be-dev-14573850302.europe-west1.run.app`, docs at `/docs`)
- **Design:** the provided Figma, rebuilt for desktop, tablet and phone (the Figma only has 1440px desktop frames)

## What you can do in the app

| Area | What is there |
|---|---|
| Landing page | What the product does, how it works and common questions. Sign-in screens open over it |
| Sign up and sign in | Email sign-up with a 6-digit code, password rules checklist, sign in with "remember me", forgot password |
| KYC | Nigeria: BVN or NIN. Ghana, Kenya, South Africa, UK and US: photos of a passport or driver's licence. Then a liveness selfie, with progress and clear errors. Large photos are scaled down to the 2 MB limit. Shows every status (not started, in progress, pending review, action required, approved, rejected, re-verification) with the next step. Screens that lead to money movement explain what is on hold until you are verified |
| Dashboard | Salary account balance (hide/show), expected next split (labelled as an estimate, with a "awaiting salary" state), salary received for the chosen period, summary cards, cash-flow chart (with a table view), salary partition, recent activity, wallets, setup checklist wizard, copy or share salary account details |
| Split rules | Add, edit, pause, delete rules by fixed amount or percentage, priority, live check that rules never allocate more than the salary. **Run split now** shows what will happen first (rules in order, what runs, what would be skipped), then the result for each rule |
| Destinations | Wallets (target, colour, **Move to Salary Account** with a review step) and beneficiaries (bank lookup, narration), with detail pages and history |
| Transactions | Filters (type, status, date range, search), detail view, printable receipt, statement as CSV or PDF (print page), split-run history with overall status (Successful, Partially completed, Failed, Pending) |
| Settings | Profile, salary account, salary income, notification preferences, change password, profile photo |
| Notifications | List, unread filter, mark one or all as read |
| Admin dashboard (`/admin`) | Its own sign-in and session, overview totals, salary payments with search, filters and receipts, Manage Users with eligibility and a salary review, each user's transactions, split rules, wallets, recipients and verification, header search, settings |

Every screen has loading, empty, error (with retry) and success states.

## Run it locally

You need Node 20.19 or newer and npm.

```bash
git clone https://github.com/CJay-Cipher/paysplit-web.git
cd paysplit-web
npm install
cp .env.example .env     # optional, the defaults already point at the provided API
npm run dev              # http://localhost:5173
```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint (includes the React Compiler rules) |
| `npm run typecheck` | TypeScript only |
| `npm test` | Unit and component tests (Vitest + Testing Library) |

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | the provided dev API | Base URL of the API, no trailing slash |
| `VITE_ENABLE_DEMO` | `false` | When `true`, shows a **Simulate salary credit** button on the dashboard so the split can be demonstrated without a real bank transfer. Leave it off for a production build |

No secrets are used. Both values are public build-time settings.

## How it is built

**Stack:** React 19, TypeScript, Vite, React Router, TanStack Query, React Hook Form with Zod, Tailwind CSS 4, Radix UI primitives, Recharts. The reasons for each choice are in [docs/TOOL-CHOICES.md](docs/TOOL-CHOICES.md).

```
src/
  components/
    layout/      app shell, header, page header, sign-out dialog
    ui/          reusable pieces: Button, Field, Select, DatePicker, Calendar, Checkbox,
                 Modal, Tabs, Toast, Card, StatCard, Badge, Avatar, Logo ...
  features/      one folder per area, each with its own pages, components, api and types
    auth/ kyc/ dashboard/ destinations/ rules/ splits/ transactions/ settings/ notifications/
  lib/           API client, session storage, money and date helpers, query client
  pages/         small stand-alone pages (not found)
  test/          shared test helpers
docs/            phases, tool choices, deployment, checklist
tests/           design-token contrast test
```

### Approach

- **Feature folders.** Each feature owns its screens, its API hooks (`api.ts`), its response normalisation (`normalize.ts`) and its tests. Shared building blocks live in `components/ui`.
- **One API client.** `lib/api.ts` handles the base URL, bearer token, JSON and multipart bodies, timeouts, error shapes and file downloads. A 401 on a signed-in request clears the session and sends the user to sign in, except for calls where a 401 only means "wrong input" (changing a password).
- **Server state with TanStack Query.** Lists and details are cached and refreshed after changes through one helper (`useRefreshAfterChange`), so the dashboard, wallets, rules and transactions never disagree.
- **Money is whole kobo.** Amounts are integers end to end. Display and input go through `lib/money.ts`, so there is no floating point drift.
- **Dates are Lagos time.** Date helpers use the Africa/Lagos calendar day, so "today" and month boundaries are right for users in Nigeria whatever their device time zone.
- **Forgiving about API shapes.** The OpenAPI file does not describe every response, so each feature reads responses through a small tolerant `normalize.ts` (covered by tests). If the live API differs in a field name, it is a one-word fix in one file.
- **Forms.** React Hook Form with Zod schemas. Errors show next to the field, are linked with `aria-describedby`, and server errors map to a readable message.
- **Split rules cannot over-allocate.** The rule form checks the amount against the salary baseline and the other active rules, and shows what is left, before anything is sent.
- **Code splitting.** Routes and the Recharts charts load on demand, behind skeletons.

### Accessibility (WCAG 2.2 AA)

- Automated check with axe on every screen, the main dialogs and the public pages: no violations.
- Keyboard: skip link, visible focus rings, arrow-key tabs and calendar, Escape closes menus and dialogs, and focus returns to the button that opened a dialog.
- Labels, error messages and live regions for toasts and loading states; the chart has a table view.
- Reduced motion is respected.
- A contrast test (`tests/contrast.test.ts`) fails the build if a colour token drops below 4.5:1.

### Where the build differs from the Figma, and why

| Change | Reason |
|---|---|
| Buttons use a slightly deeper blue (`#0a7ac5`) instead of `#33A7F5`; links use `#0b6cb0` | White on `#33A7F5` is only 2.6:1. The deeper blue keeps the same hue and passes 4.5:1. The brand blue is still used for icons, charts, glows and the logo |
| Secondary text and status colours slightly darker | The Figma greys and tinted-badge text fall under 4.5:1 |
| Notification preferences are one table, not tabs | Matches how the API returns them (channels by event) and is easier to use with a keyboard |
| BVN one-time-code frame and "Link account" step skipped | The API has no endpoint for them |
| Tablet and phone layouts designed from the desktop frames | The Figma has desktop frames only |
| Wallet form buttons read "Save wallet" and "Save and add rule" | Clearer than "Save" and "Create Rule" |

### Where the API and the PRD differ

The PRD describes the full product. The provided API implements a slice of it, so the app follows the API and says so wherever a difference is visible.

| PRD | API / this app | What the app does |
|---|---|---|
| Priority 1 to 10 | Priority 1 to 100, lower runs first | Accepts 1 to 100 |
| Rules can be Draft, Active or Paused | Active or paused only | "All, Active, Paused" filters, no Draft |
| Unverified users may create draft split rules | Saving a rule is refused (`KYC_REQUIRED`), even paused | The rule form is locked until you are verified |
| Unverified users may add Beneficiary details | The account lookup is refused (`KYC_REQUIRED`), and a recipient cannot be saved without it | Adding a recipient is locked until you are verified |
| Percentages use the original salary | A manual Run now applies percentages to the current salary balance | The Run now preview uses the same basis as the API and labels itself an estimate |
| Statements as CSV and PDF | CSV only | CSV from the API, plus a print-to-PDF statement page |
| Skipped rule shows requested and available amounts | Depends on the run detail | Shown when the API returns them |
| Notification channels: email, push, SMS | Only email is delivered | All preferences are shown, with a note that only email is sent |
| Fees on a Wallet to salary move | The API shows none before the move | The review step says no fee applies. This is an internal move |
| Admin dashboard | Separate app | Built here under `/admin`, with its own session |
| Admin sends a test salary | There is no admin pay-in endpoint | **Review salary** shows the account and active rules for an eligible user, and says nothing can be sent. No success is ever faked |
| Admin sees split execution history | There is no admin split-run endpoint | Each salary payment's details show what every rule did, when the API sends it |
| Admin notifications, deleting a user's recipient (both in the design) | No endpoints | Left out |

## Deploy

The app is a static single-page build, so any static host works. Step-by-step Vercel instructions are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). `vercel.json` already contains the rewrite that makes deep links work.

## More documents

- [docs/TOOL-CHOICES.md](docs/TOOL-CHOICES.md): the tool-choice writeup
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): deploying to Vercel
- [docs/CHECKLIST.md](docs/CHECKLIST.md): the brief, point by point, with where each is met
- [docs/PHASES.md](docs/PHASES.md): the build plan and what each phase delivered

## Known limits

- The admin screens were built from the OpenAPI file and checked with mock data. The file does not describe the replies, and they have not been checked against a live admin account, so a field may need a one-line change in `src/features/admin/normalize.ts`.
- The OpenAPI file does not describe most replies. The ones for rules, split runs, transfers and wallet totals were checked against a live sandbox account. The normalisers accept several spellings for each field, but a field named very differently on other data would need a one-line change.
- The API only has a CSV statement. The PDF statement and receipts are print-friendly pages, saved as PDF with the browser's Print dialog. A PDF statement lists up to 2,000 transactions; narrow the dates for more.
- The KYC selfie step uses the device camera, with an image upload as the fallback when there is no camera or permission is denied. The identity and liveness checks themselves are done by the API.
