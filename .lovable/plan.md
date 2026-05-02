## Goal
Unify payments across imisi Health, automate marketplace fulfillment on payment confirmation, and upgrade the imisi Personal Health Assistant to handle access end-to-end including HMO checks.

## 1. Universal Payment Component

Build a single reusable `PaymentMethodSelector` used everywhere money changes hands (appointments, DOT HMO enrollment, Confam Health, marketplace services, top-ups).

Three tabs:
- **Card (Paystack)** — initialize transaction via new `paystack-pay` edge function, redirect to Paystack checkout, verify on callback.
- **imisiPay wallet** — existing `dot-wallet` debit flow (already works for some surfaces; standardize through the component).
- **Bank transfer** — show fixed details: imisi HealthCARE LTD · 1006790022 · DOT Microfinance Bank · unique reference per transaction.

Files:
- `src/components/payments/PaymentMethodSelector.tsx` (new, shared)
- `src/components/payments/PaystackButton.tsx`
- `src/components/payments/BankTransferPanel.tsx`
- Refactor call sites: `BookAppointmentModal`, `DotHmoPlans`, `DashboardConfamHealth`, `PayConfamHealth`, wallet top-ups.

## 2. Paystack Integration (test mode)

- Request secrets `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY` (test).
- New edge function `paystack-pay` with actions: `initialize`, `verify`, `webhook`.
- Webhook validates `x-paystack-signature` (HMAC-SHA512), then routes to fulfillment handler based on `metadata.purpose` (appointment | hmo_enrollment | confam | wallet_topup | marketplace_service).

## 3. Bank Transfer Auto-Detect (DOT Webhook)

- New edge function `dot-bank-webhook` consuming DOT MFB transfer notifications for the company account 1006790022.
- Match by unique reference embedded in narration (e.g. `IMS-{purpose}-{shortId}`).
- On match → same fulfillment dispatcher as Paystack.
- Manual admin confirm fallback in Admin Dashboard for unmatched transfers.

## 4. Unified Payments Schema

New table `payments`:
- id, user_id, purpose (enum), reference (unique), amount, currency, method (card|wallet|bank), provider (paystack|dot|imisipay), status (pending|paid|failed|refunded), metadata jsonb, paid_at.
- Backed by RLS: user sees own; admin sees all; service role writes.

New table `provider_payouts`:
- id, provider_id, payment_id, gross_amount, platform_fee, net_amount, status (queued|paid), payout_method, paid_at.

## 5. Hybrid Payout Logic

Edge function `fulfill-payment` (called by Paystack webhook + DOT webhook + wallet success):

```text
on payment confirmed:
  mark payments.status = paid
  switch purpose:
    appointment / marketplace_service:
      if method == wallet:
        debit patient wallet, credit provider wallet (instant), 10% fee to platform wallet
      else (card | bank):
        funds in imisi corporate account → enqueue provider_payouts row (net = gross * 0.9)
      mark appointment.status = confirmed
      send notification email + WhatsApp link
    hmo_enrollment / confam:
      activate plan, send welcome email
    wallet_topup:
      credit user wallet
```

Provider sees pending payouts in dashboard; admin batch-settles.

## 6. Service Auto-Delivery

- Appointment status flows: `pending_payment → confirmed → in_progress → completed`.
- Realtime subscription on `appointments` so provider's queue updates instantly when payment confirms.
- Telemedicine appointments auto-generate a video room link on `confirmed`.
- Diagnostics/pharmacy orders auto-create a fulfillment task in provider dashboard.

## 7. Personal Health Assistant Upgrade

Extend `health-assistant` edge function with tool-calling. Tools:
1. `triage_symptoms` (existing reasoning)
2. `find_providers` (uses `find_nearby_providers` RPC)
3. `check_hmo_coverage` — looks up active Confam / DOT HMO plan for user, returns covered services + copay.
4. `book_appointment` — creates appointment row in `pending_payment`.
5. `initiate_payment` — returns payment options (card/wallet/bank) + Paystack init URL or wallet quote, applying HMO copay.
6. `confirm_status` — polls payment + appointment status.

Chat UI:
- Inline action cards rendered when assistant calls a tool (provider list, payment selector, confirmation).
- HMO badge shown when coverage applies; price shown as "Covered by Confam — you pay ₦X copay".

## Technical Details

- Secrets to add: `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`. DOT webhook secret `DOT_WEBHOOK_SECRET` for signature validation (or shared API key — confirm with DOT docs).
- Reference format: `IMS-{8 char purpose code}-{nanoid 10}`.
- Platform fee: 10% (configurable in `platform_settings` table; default seeded).
- All edge functions: zod validation, CORS, idempotency by `reference`.
- Migration creates `payments`, `provider_payouts`, `platform_settings`, plus RLS + triggers.

## Rollout Order

1. Migration + secrets prompt.
2. `paystack-pay` + `dot-bank-webhook` + `fulfill-payment` edge functions.
3. Shared `PaymentMethodSelector` component.
4. Refactor existing payment surfaces to use it.
5. Provider payout dashboard + admin manual-confirm UI.
6. Assistant tool-calling upgrade.
7. End-to-end test on appointments path.

## Out of Scope (this pass)

- Live Paystack keys (test only).
- Automated provider bank disbursement (Paystack Transfers) — payouts stay admin-batched until you ask for that.
- Multi-currency.