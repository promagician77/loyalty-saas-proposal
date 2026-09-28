# Loyalty SaaS Phase 1 - proposal site

Static site (HTML, CSS, JS). No build step, no dependencies. All demo data lives in the browser.

## Tabs
- **Live demo** - two sample merchants (stamp card and points) on one platform. Switch merchant and role (super admin, owner, cashier). The customer phone joins by QR in French, Arabic (right to left), or English. The cashier stamps, adds purchases, and redeems. A lookup of another merchant's code is refused. Every action appears in the event stream that the Wallet adapters subscribe to in Phase 2.
- **Architecture** - system diagram, core-to-Wallet field mapping, and stack with reasons.
- **Delivery** - two-week plan, handover pack for the Wallet specialist, and the opening question.

## Run locally
```
npm run dev
```
Open http://localhost:3000

## Deploy to Vercel
CLI: `npm run deploy`, log in, accept the defaults.
GitHub: push this folder, then in Vercel choose Add New > Project, import it, pick "Other" as the framework, and leave build settings empty.

## Before sending
- Rename the Vercel project, e.g. `josinaldo-loyalty-mvp.vercel.app`.
- No email, phone, or booking links - Upwork does not allow contact details before a contract.
- Direct links: `/#arch` opens Architecture, `/#plan` opens Delivery.
