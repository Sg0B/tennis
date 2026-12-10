# Architettura tecnica
## Stack proposto
React + TypeScript + Vite, CSS tokens (Tailwind facoltativo), React Router, PWA manifest/service worker. Node.js TypeScript API (Fastify proposto), Supabase Auth/Postgres, Stripe Checkout/Billing, Resend email, OpenAI API solo admin. Monorepo leggero npm workspaces: apps/web, apps/api, packages/shared, supabase/migrations, docs, references. Non introdurre servizi reali nello sprint 01.

## Confini
Browser → API autenticata → Postgres. Supabase Auth Google; RLS difesa aggiuntiva. Nessuna service-role key, Stripe secret o AI key nel client. Backend valida identità, ruolo, famiglia, prezzi, regole e stato. Adapter PaymentProvider separa checkout, subscription, webhook, refund dal provider. Email adapter e Calendar adapter analoghi.

## Modello dati logico
| Entità | Campi essenziali |
|---|---|
| profiles | auth_user_id, role, display_name |
| households / household_members | owner, beneficiary, relationship, permissions |
| students | profile opzionale, household, display_name, active |
| venues | name, timezone, court metadata |
| recurrence_series | type, venue, DTSTART, RRULE, end, timezone |
| calendar_events | series_id, occurrence_key, start/end, type, status, exception |
| availability_slots | venue, start/end, status, published, version |
| bookings | student, slot, status, price_snapshot, payment/credit reference |
| products / price_versions | type, price_cents, currency, duration/credits, validity, active |
| orders / payments | customer, amount, provider IDs, status |
| subscriptions | provider ID, plan, cycle, status |
| credit_wallets / credit_entries | owner, signed minutes, reason, source_id, expiry |
| gift_cards | code_hash, value/credits, status, expiry, redemption |
| promotions | scope, eligibility, price rule, dates, approval |
| waitlist_entries / offers | student, preferences, slot, expiry, status |
| consents | subject, purpose, version, status, timestamp |
| notifications / outbox | event, recipient, template, status, dedupe key |
| fiscal_records | payment reference, document status, export metadata |
| ai_proposals / audit_log | actor, action, rationale, approval, timestamp |
| settings | typed business configuration, feature flags |

Store money as integer cents, credits as integer minutes, timestamps UTC with Europe/Rome display. Recurrence uses local timezone and DST-safe expansion. Version prices; historical orders immutable. Ledger append-only, reversals as new entries. Never derive financial truth from an LLM.

## Invariants
- Prevent overlapping instructor bookings at DB level (range exclusion or equivalent transactional constraint); lock slot and wallet during booking.
- Idempotency keys for booking, refund, webhook and cycle credits; unique provider event IDs.
- Payment state and booking state separate; handle expired holds, failed payments, retries and late success via reconciliation.
- Status transitions validated server-side; notification outbox committed with domain transaction.
- No negative credits; validate expiry and beneficiary. Refunds/credit restorations exactly once.
- Recurrence edits preserve historical bookings; warn on conflicts, never silently delete.

## API outline
GET /me, /students, /availability, /bookings, /wallets, /products, /score
POST /bookings, /bookings/:id/reschedule, /bookings/:id/cancel
POST /checkout, /gift-cards/redeem, /waitlist
POST /webhooks/stripe (raw body signature verification)
Admin endpoints for calendar, recurrence, settings, products, prices, promotions, weather actions, reports, approvals.
GET /assistant/menu returns authorized context/actions; no LLM endpoint for students.
All mutation endpoints validate schema, authorization, idempotency and return structured errors.

## Security and privacy
RLS per user/household; admin role assigned server-side; least privilege; MFA admin recommended. Rate limits, CSRF if cookie auth, secure cookies, CSP, input validation, redacted logs, secret rotation, dependency scanning. Minimize minor data; guardian authorization and separate marketing consent. Define retention, export/deletion and backups with restore tests. No real personal data in staging. AI admin: restricted tools, structured outputs, data minimization, untrusted text treated as data, human approval, token/request budget, audit. Never expose raw database or arbitrary SQL to LLM.

## Deployment proposed
GitHub repo tennis-coaching; staging tennis.sourlemon.cloud on Aruba VPS/Caddy. Build static web; API behind reverse proxy; separate staging environment, TLS, access protection, noindex, test Stripe keys, separate database. Use Docker Compose or systemd after inspecting existing server; do not overwrite existing Caddy config. CI lint/typecheck/test/build; deploy only with explicit approval, backup and rollback. .env.example with placeholders, .env ignored. No credentials in Git.

## Sprint 02.1 · Registro locale e migrazione

Il record localStorage esistente conserva calendario, profili, lista d'attesa e prenotazioni. La normalizzazione aggiunge `business` e `lessons` senza cambiare la chiave. Le prenotazioni legacy pagate in ore sono importate al valore della tariffa demo applicabile e preservano lo slot. Al primo salvataggio il record normalizzato viene conservato. Le operazioni economiche usano interi in centesimi. Il wallet è un registro di movimenti con allocazione ai lotti, provenienza, scadenza e valore economico. Ordini, commissioni, costi e prezzi di lezione sono acquisiti al momento dell'operazione. Le mutazioni passano dalla stessa scrittura del record e da Web Locks quando disponibile. Rif. `business.ts`, `lessons.ts` e `demo.ts`.

In futuro migrare verso transazioni lato server con vincoli di unicità per ordini, utilizzi, rimborsi e movimento contabile, con lock sul wallet e riserva stock. Validare l'identità di titolare e beneficiario, i limiti di vendita, l'accesso agli inviti e la provenienza delle operazioni. Il prototipo usa un solo wallet familiare nel browser e non garantisce isolamento tra utenti o dispositivi.
