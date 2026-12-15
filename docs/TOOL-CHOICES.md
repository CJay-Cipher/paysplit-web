# Tool choices

The brief asks for the framework, libraries and tools used, and why. The guiding rule was **keep the stack small, mainstream and easy for another developer to pick up**. Every dependency below earns its place, and nothing is installed "just in case".

## Framework and build

| Tool | Why |
|---|---|
| **React 19 + TypeScript** | The most widely known UI stack, so reviewers and teammates can read it quickly. TypeScript catches API shape mistakes at build time, which matters a lot for money screens |
| **Vite** | Fast dev server and build, zero config for a single-page app, deploys to any static host. A framework with server rendering (Next.js) would add routing and hosting complexity the product does not need: every screen is behind sign-in and talks to a separate API |
| **React Router** | Standard client routing: protected routes, nested layouts, lazy-loaded pages |

## Data and state

| Tool | Why |
|---|---|
| **TanStack Query** | All API data is server state. It gives caching, loading and error states, retries and refresh-after-change for free, and replaces a hand-written global store. There is no Redux or similar, because there is almost no client-only shared state (the session token and a few UI toggles) |
| **React Hook Form + Zod** | Forms with many fields and strict rules (BVN, passwords, split rules). Zod schemas give one source of truth for validation and error messages, and the same schema types the form values |
| **date-fns** | Small, tree-shakeable date maths and formatting. The calendar, Lagos-time helpers and statement dates use it |

## UI

| Tool | Why |
|---|---|
| **Tailwind CSS 4** | Design tokens (colours, radii, shadows) live in one CSS file and are used by every component, so spacing and type stay consistent and match the Figma. No separate CSS files to keep in sync |
| **Radix UI primitives** (dialog, popover, switch, tabs) | Accessible behaviour is the hard part of these widgets: focus trapping, keyboard support, roles and announcements. Radix provides that with no styling, so the look is entirely ours. Used instead of a full component kit (MUI, Chakra), which would fight the Figma and add weight |
| **Own components** (Button, Field, Modal, Calendar, DatePicker, Checkbox, Tabs ...) | Built on the above so the app has one consistent look and a native-free feel, for example a custom calendar instead of the browser date input |
| **lucide-react** | One consistent icon set, imported per icon so unused icons are not shipped |
| **Recharts** | Declarative charts that work in React with little code. It is the heaviest dependency, so it is lazy-loaded and the chart also has a table view |
| **Inter and DM Sans via Fontsource** | Fonts are bundled with the app, not fetched from a third party, which is better for privacy and loads reliably |
| **clsx** | Tiny helper for conditional class names. `tailwind-merge` was deliberately not added; the few components that need variants use explicit variant props instead |

## Quality

| Tool | Why |
|---|---|
| **Vitest + Testing Library + jsdom** | Same config as Vite, so tests run fast with no extra build setup. Tests cover money maths, allocation checks, response normalisers, API error handling, forms and dialogs, verification, navigation, the admin screens and the design-token contrast |
| **ESLint** with `typescript-eslint`, React Hooks (including the React Compiler rules) and React Refresh | Catches real bugs such as state set inside effects, and keeps components and helpers in separate files |
| **axe-core** (run during development, not shipped) | Automated accessibility scan of every screen and dialog. It is not a project dependency, to keep installs light |
| **Playwright** (run during development, not shipped) | Used to look at every screen from 360 to 1440 pixels wide with mocked API data, and to test keyboard use and offline states |

## Development assistant

| Tool | Why |
|---|---|
| **Claude Code** (AI coding assistant) | Helped write code, tests and documentation and run checks, which mattered in a 2 day timebox. I set the direction, reviewed the results and made the decisions. The project rules it worked under are in [`CLAUDE.md`](../CLAUDE.md) |

## Hosting

| Tool | Why |
|---|---|
| **Vercel (free tier)** | One-click import from GitHub, preview URLs, free for this use. `vercel.json` adds a single rewrite so deep links such as `/transactions` load the app |

## Services and platforms

| Service | Why |
|---|---|
| **PaySplit API (the provided dev sandbox)** | The only backend the app calls: sign-in, verification, money movement and the admin screens |
| **Figma** | The provided design, used as the reference for every screen |
| **GitHub** | Public code repository; each push to `main` deploys |

## Things considered and left out

- **Next.js or Remix:** no server-rendering need, more moving parts to host and explain.
- **Redux, Zustand:** nothing to put in them once server data lives in TanStack Query.
- **A component kit (MUI, Chakra, shadcn):** heavier, and harder to make faithful to the Figma. Radix gives the accessibility without the look.
- **A date picker library:** a small custom calendar covers the one need and keeps the look consistent.
- **A CSS-in-JS library:** Tailwind keeps tokens and styles in one place with no runtime cost.
- **Storybook:** useful on a larger team, not worth the setup in a 2 day slice.
