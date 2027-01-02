# Lumo

**Clear rent tracking for independent landlords, without the complexity.**

Lumo is a simple, calm, and reliable tool designed to help landlords manage rental rooms, payments, and history without needing spreadsheets or messy notebooks.

---

## 📖 Documentation

The project documentation is split into two main guides:

-   **[Product Overview](./docs/product.md)**: Understand the "Why" behind Lumo - target audience, core problems we solve, principles, and roadmap.
-   **[Development Guide](./docs/development.md)**: Understand the "How" - tech stack, project structure, setup instructions, and coding conventions.
-   **[Analytics Guide](./docs/analytics.md)**: What we track with Umami, event properties, configuration, and how to test events locally or in preview.

---

## 🚀 Quick Start

If you just want to get the app running locally:

### Prerequisites

- Node.js 26.x and npm (matching `engines` in `package.json`)
- A Supabase project (URL, publishable key, secret key) for auth and the database
- SePay Test mode credentials (bank name, bank account, webhook secret) only if you want to test billing — see the [Payments Guide](./docs/sepay-payments.md)

### Setup

1. `npm install`
2. Create `.env.local` (refer to `development.md` for required variables)
3. `npm run dev`

Navigate to [http://localhost:3000](http://localhost:3000).

---

## 🛠️ Tech Stack

-   **Framework**: Next.js 16 (App Router) with React 19
-   **Language**: TypeScript 6 (strict mode)
-   **Database & Auth**: Supabase (Postgres + Google OAuth)
-   **Payments**: SePay (VietQR bank transfer + HMAC webhook)
-   **Styling**: Tailwind CSS 4
-   **UI Primitives**: shadcn/ui & Radix UI
-   **State Management**: Zustand
-   **Validation**: Zod
-   **Internationalization**: next-intl
-   **Email**: Resend
-   **Video**: Remotion
-   **Testing**: Vitest + Testing Library
-   **Linting/Formatting**: Biome
-   **Dead Code Analysis**: Fallow
