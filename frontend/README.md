# Frontend

React, TypeScript and Vite. Run `npm --prefix frontend test`, `npm --prefix frontend run lint` and `npm --prefix frontend run build` from the repository root.

## UI conventions

- **Tokens** live in `src/styles/tokens.css`: colours (`--brand-*` is the one brand colour to change), spacing, radius, shadows and font sizes. Use these variables; do not write hex colours, pixel paddings or font sizes in components or pages.
- **Component styles** live in `src/styles/components.css` and are built only from tokens. Both files are imported once in `src/main.tsx`.
- **Icons** come from `lucide-react`: 16 in text and buttons, 18 in navigation, 20 in stat cards. Icon-only buttons need an `aria-label`.
- **Shared components** in `src/components/`: `AppShell` (sidebar and page area), `PageHeader`, `Card`, `StatCard`, `DataTable`, `Badge` and `StatusBadge`, `Button` and `ButtonLink`, `Field` (label, help and error around an input), `EmptyState`, `Skeleton` and `LoadingState`, `ErrorBanner` (with Retry) and `Toast` (`useToast()`).
- **Page shape**: `PageHeader` (title, one line, primary action on the right), then content in `Card`s. Filters sit in a `toolbar` row at the top of the card they filter. Every list has a skeleton, an empty state and an error state with Retry.
- **Formats**: dates through `formatDate` ("12 Mar 2024"), numbers through `formatNumber`, in `src/format.ts`.
- **Shell, dashboard and form layout** styles live in `src/styles/showcase.css` (sidebar with user card, top bar with search, 12-column `grid-12` with `col-*` cards, profile header, form sections with a sticky action bar). Inter is loaded from `@fontsource-variable/inter`; chart colours are the `--chart-*` tokens.
- **More components**: `Avatar` (tone chosen from the name), `RowMenu` (the "..." action menu), `FormSection` (title left, fields right), and `StatCard` with an optional `trend`. Charts use `recharts` inside a `Card`.
- **Visual review**: `npm --prefix frontend run visual` serves the app with sample API data (`e2e/visual.spec.ts`) and writes screenshots of every screen at 1440px and 375px to `.screenshots/` at the repository root. Add a screen to the `screens` list and fixtures when you add a route.
- **Adding a component**: put it in `src/components/`, style it with a class in `components.css` that uses tokens, and add a small test in `components.test.tsx`.
