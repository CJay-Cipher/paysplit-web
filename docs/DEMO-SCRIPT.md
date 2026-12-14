# Demo video script (target 4 minutes, limit 3 to 5)

Record at 1440 x 900 in a clean browser window. Use a **new throwaway email** so sign-up and KYC can be shown from the start, and have the live URL open. Keep a second tab with the API docs closed, so there is nothing to distract.

Speak plainly. Say what you are doing and why, not every click.

| Time | Screen | Say and show |
|---|---|---|
| 0:00 | Live URL, landing page | "This is PaySplit: it splits your salary into savings wallets and payments to people, automatically. I built the web app against the provided API and Figma, deployed on Vercel." Mention the stack in one line: React, TypeScript, Vite, TanStack Query, Tailwind. |
| 0:20 | Sign up | Create an account. Show the live password checklist and an inline error (for example a bad email). Enter the 6-digit email code, set a password. |
| 0:55 | KYC | Open **Complete KYC**. Pick the country (Nigeria uses BVN or NIN; the others use a passport or driver's licence). Enter BVN or NIN, then the selfie step. Show the progress and what happens on an error. |
| 1:25 | Dashboard, new account | Point out the empty states and the setup banner with its progress ring. Open **Complete Onboarding** to show the checklist, then continue into the setup steps and add salary income (employer, monthly amount, payday). |
| 1:50 | Destinations | Create a wallet with a target, then add a beneficiary (bank lookup shows the account name). Mention the custom controls (calendar, select). |
| 2:20 | Split rules | Add a rule by percentage and one by fixed amount. Try to over-allocate: show the clear validation that blocks it, and the "left to spend" bar. |
| 2:50 | Dashboard, live | Click **Simulate salary** on the balance card (demo flag), then **Run split now**. Show the preview (what will run and what would be skipped), confirm, then the result with each rule's status. Show the balance, cash flow chart (and its table view), salary partition and recent activity updating. |
| 3:20 | Transactions | Filter by type and date range with the calendar, open a transaction, open the receipt and show Print or save PDF, then open the PDF statement and export the CSV statement. |
| 3:45 | Settings and notifications | Change a notification preference, show the notifications list. |
| 4:00 | Quality, in 20 seconds | Resize to a phone width and use the bottom tab bar. Press Tab to show focus rings. Mention: axe scan clean, WCAG AA contrast test, loading/empty/error states everywhere, tests and lint in CI-ready scripts. Close with the README and tool-choice document in the repo. |

## Before recording

- Run through the whole flow once so you know the real data is saved.
- Turn off notifications and close other tabs.
- If you want the dashboard to look full, create two wallets, one beneficiary and two rules before recording, then record the sign-up part separately with a second account.

## If something fails on camera

Say what happened and show the error message: the app is designed to show a clear message and a retry button. That is part of the quality story.
