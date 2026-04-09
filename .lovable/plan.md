
# imisi xPA: AI-Powered Clinical Workflow Infrastructure

## What Already Exists
- Patient queue dashboard (XPAQueueDashboard)
- Single-patient consultation view (XPAConsultation) with SOAP, Dx, Rx, Referral actions
- Voice dictation (useSpeechToText)
- SSE streaming from consultation-assistant edge function
- HMO pre-auth flags (XPAHmoPreAuth)
- Prescription wallet integration (XPAPrescriptionWallet)
- Consultation history (XPAConsultationHistory)
- Save to EMR + PDF export (basic window.print)

## Phase 1: Database — Provider Settings & Vitals
**Migration:**
- Create `provider_settings` table: specialty, custom_prompt, default_language, facility_name, facility_address
- Add vitals columns to `appointments` or create `patient_vitals` table: bp_systolic, bp_diastolic, temperature, pulse, spo2 (recorded per consultation)

## Phase 2: Provider Settings Page
- New settings section in Provider Dashboard under "Settings"
- Specialty selector (GP, Cardiologist, Pediatrician, OB/GYN, Surgeon, Dermatologist, etc.)
- Custom prompt textarea for tuning xPA behavior
- Default patient language selector
- Facility name and address fields
- Auto-loads into consultation-assistant edge function context

## Phase 3: Enhanced Patient Queue (Left Sidebar)
- Redesign queue cards to show: chief complaint, vitals, allergies, HMO status, last consultation summary
- Add vitals entry when starting a consultation (quick form for BP, temp, pulse, SpO2)
- Show last consultation summary for returning patients

## Phase 4: Multi-Patient Tabbed Consultations
- Support up to 3 active consultations simultaneously
- Each tab maintains independent state (notes, results, streaming)
- Tab shows patient name + status indicator
- Closing a tab doesn't lose data until explicitly completed

## Phase 5: Real-Time SOAP Generation
- Debounced auto-generation: as provider types consultation notes, SOAP note updates in a live preview panel
- Split-pane layout: notes input (left) → live SOAP preview (right)
- Provider can still manually trigger specific actions (Dx, Rx, Referral)

## Phase 6: Enhanced Output Actions (Bottom Bar)
- Sticky bottom action bar with one-click buttons:
  - Prescription (pre-filled, editable)
  - Referral letter (pre-filled with facility info from settings)
  - PDF export (proper formatted document)
  - "Mark Complete" — moves patient to completed, advances queue
- Pass provider settings (facility name, specialty) into AI context

## Phase 7: Edge Function Updates
- Update consultation-assistant to accept provider settings (specialty, custom prompt, facility info)
- Include vitals in patient context
- Include last consultation summary in context

## Implementation Order
1. Phase 1 (DB) → Phase 2 (Settings UI) → Phase 7 (Edge function)
2. Phase 3 (Queue) → Phase 4 (Tabs)  
3. Phase 5 (Real-time SOAP) → Phase 6 (Bottom bar)
