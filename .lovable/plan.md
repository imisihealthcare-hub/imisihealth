

# xPA Consultation Code Review — Bugs Found

## Critical Bugs

### 1. Patient data join returns array, not object
In `XPAQueueDashboard.tsx` (line 61), the Supabase query uses `patient:patients(...)` which joins via `patient_id → patients.id`. Since there's no foreign key defined, Supabase may return the patient as an **array** (not an object). The code casts it as `QueueAppointment[]` where `patient` is typed as a single `PatientData` object. If the join returns `[{...}]` instead of `{...}`, every `p.full_name`, `p.gender`, etc. will be `undefined`.

**Fix**: After fetching, map the data to normalize `patient` — e.g. `patient: Array.isArray(row.patient) ? row.patient[0] : row.patient`.

### 2. SSE parse error causes infinite retry loop
In `XPAConsultation.tsx` (line 178-179), when JSON parsing fails on a partial SSE chunk, the code **pushes the line back into the buffer** (`buffer = line + "\n" + buffer`), then `break`s the inner while loop. On the next outer `reader.read()`, new data appends to buffer, which re-processes the same bad line. If the line is genuinely malformed (not just incomplete), this creates an **infinite loop** that hangs the UI.

**Fix**: Only re-buffer the line if it's the last line (no trailing newline). Otherwise, skip it.

### 3. `wallet_transactions` insert missing required `balance_after` column
In `XPAPrescriptionWallet.tsx` (line 64), the insert into `wallet_transactions` does not include `balance_after`, which has a default of `0`. This means every prescription charge will record `balance_after = 0`, which is incorrect and could corrupt wallet balance tracking.

**Fix**: Either fetch the current wallet balance first and compute `balance_after`, or handle this server-side via a database trigger/edge function.

### 4. RLS will block prescription wallet inserts from providers
The `wallet_transactions` INSERT policy requires `wallet_id IN (SELECT id FROM wallets WHERE user_id = auth.uid())`. When a **provider** inserts a transaction for a **patient's** wallet, `auth.uid()` is the provider — not the patient. This will fail with an RLS violation.

**Fix**: Either add an RLS policy allowing providers to insert pending charges, or move this logic to an edge function using the service role key.

### 5. `consultation_notes` RLS blocks provider reads of other providers' notes
The History tab (`XPAConsultationHistory.tsx`) fetches notes by `patient_id`. The RLS policy "Providers can view own consultation notes" only allows providers to see notes **they** created. If a patient saw multiple providers, the current provider won't see prior notes from other providers — which defeats the purpose of a shared EMR history.

**Fix**: Add an RLS policy allowing providers who have an active appointment with the patient to view all notes for that patient, or broaden the provider SELECT policy.

## Minor Issues

### 6. `savedNoteIds` tracks by array index, not database ID
In `XPAConsultation.tsx` (line 264), `saveToEMR` marks results as saved using their array index (`idx`). If a user generates, say, a SOAP note, saves it, then generates a prescription, the indices shift in the filtered view. The "Saved" badge could appear on the wrong result.

**Fix**: Track by a unique key (e.g. `action + timestamp`) or by the returned database `id` from the insert.

### 7. `patients` table RLS blocks provider reads
The `patients` table RLS only allows `user_id = auth.uid()`. The `XPAPrescriptionWallet` component queries `patients` by `id` (line 38-42), but the logged-in provider is not the patient. This query will return `null`, causing "Patient not found" errors.

**Fix**: Add a provider SELECT policy on `patients` for providers who have appointments with that patient, or move wallet logic to an edge function.

### 8. Dynamic `border-${color}` classes won't work with Tailwind
In `XPAHmoPreAuth.tsx` (line 42), template-literal class names like `border-${color}-200` are not detected by Tailwind's JIT compiler and will not generate the corresponding CSS.

**Fix**: Use full static class names with conditional logic.

## Recommended Implementation Order

1. **Fix patient join normalization** (Bug 1) — will crash the queue immediately
2. **Fix RLS for patients table** (Bug 7) — blocks wallet flow
3. **Fix RLS for wallet_transactions** (Bug 4) — blocks wallet flow
4. **Move wallet charge to edge function** (Bugs 3, 4, 7 combined) — cleanest fix
5. **Fix SSE buffer logic** (Bug 2) — prevents UI hang
6. **Fix savedNoteIds tracking** (Bug 6) — cosmetic but misleading
7. **Fix Tailwind dynamic classes** (Bug 8) — cosmetic
8. **Broaden consultation_notes RLS** (Bug 5) — feature gap

