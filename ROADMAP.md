# Roadmap
## Sprint 01 — Visual prototype (0.1.0-alpha)
1. Scaffold React/TS/Vite, router, tokens, fonts, responsive shell.
2. Recreate approved icon family as SVG; design missing functional icons.
3. Build public home, student home, day/slot picker, confirmation.
4. Build credits/products, score, deterministic assistant, family selector and basic gift card views.
5. Demo weather, waitlist and empty/error/offline states.
6. Implement PWA shell, reduced motion and scoreboard/pallina loaders.
7. Test responsive widths 320/375/390/430/768/1440, keyboard and accessibility.
8. Build and review on real phone. Staging deployment only after approval.
Acceptance: visual comparison with reference, no generic template, working navigation, simulated booking updates balance once, no external API or real data. Demo state resettable. No real payment.

## Sprint 02 — Admin prototype
Calendar and recurrence editor, availability publishing, product/price editor, family/student records, dashboard, feature flags, bulk weather preview. Demo changes reflected in student screens.

## Sprint 03 — Backend
Auth, migrations, RLS, booking/credit transactions, recurrence and exceptions, API integration. Tests for simultaneous bookings, household isolation, DST, expired credits and unauthorized access.

## Sprint 04 — Commercial
Stripe test checkout, webhook replay, subscription cycles, gift card redemption, promo pricing, fiscal export. Test failed payments, late webhook, refund, duplicate events, capacity.

## Sprint 05 — Operations
Notifications/outbox, calendar sync, waitlist offers, weather, consent, direct links. Test notification dedupe and opt-outs.

## Sprint 06 — Admin AI (V1.1)
Read-only analysis and proposal workflows, approval gates, audit, budgets and injection tests. No autonomous sending or pricing.

## Sprint 07 — V1.2 and launch readiness
Connect deterministic assistant to real authorized data; test all branches and links. End-to-end tests, privacy/fiscal validation, user testing, backup restore, staging review. Production launch separately approved.

## Definition of done
Typecheck, lint, tests and build pass; no secrets; accessible UI; documented changes; acceptance criteria verified; known issues disclosed. Version and commit each increment. No claim of deployment without verification.

## Sprint 02.1 · UX, Wallet e gestione commerciale

Prototipo locale di navigazione persistente, calendario visuale, gestione lezione, wallet, pacchetti e promozioni configurabili, Palla Break, rimborsi alternativi, Cassa e Coach dimostrativo. L'integrazione reale resta negli sprint backend e commerciali successivi. La verifica su Safari iOS fisico rimane parte del collaudo di staging.
