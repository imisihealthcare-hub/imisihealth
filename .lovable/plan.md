
# Standardize Icons Site-Wide

## The standard format

Matches the "Healthcare Facilities" / "Products & Services" cards on the homepage:

```
[ tinted rounded-xl square ]  <- container
       [ lucide icon ]         <- centered, primary or secondary color
```

Concretely:
- Container: `w-12 h-12 rounded-xl flex items-center justify-center`
- Tint: `bg-primary/10` (with `dark:bg-[#000ec3]`) OR `bg-secondary/10` (with `dark:bg-[#000ec3]`)
- Icon: `w-6 h-6 text-primary` (or `text-secondary`), `dark:text-white`
- Sizes: `lg` (56px), `md` (48px, default), `sm` (40px), `xs` (32px) for tighter spaces

## Step 1 — Create `<IconBadge>` component

New file: `src/components/ui/IconBadge.tsx`

A single reusable component that renders the tinted square + lucide icon, with `variant` (primary | secondary), `size`, and `icon` (lucide component) props. This becomes the canonical way to render any "feature" / "category" / "section" icon.

## Step 2 — Define what gets standardized

**Wrapped in IconBadge (the standard format):**
- Section/category/feature icons (Services, How It Works steps, Stats cards, Solutions menu items, About page values, Press cards, ApiDocs feature highlights, dashboard module tiles, wallet quick actions, xPA preset cards, admin section headers, Marketplace facility/service tiles, Footer contact rows, etc.)
- Empty-state illustrations
- Avatar-style icons next to names/titles

**Stays inline (NOT wrapped) — wrapping these would break the UI:**
- Icons inside buttons (`ArrowRight`, `Plus`, `Save`, `Trash`, etc.) — buttons are already a contained UI element; nesting a tinted square inside makes the button balloon to ~70px tall
- Icons inside form inputs (`Search` magnifier, password eye toggle, calendar picker)
- Tiny inline metadata icons sitting on the same baseline as a single line of text (`MapPin` before "Lagos, Nigeria", `Clock` before a time, `Star` in ratings) — wrapping breaks line-height
- Close/dismiss icons (`X` in dialogs, toasts, sheets)
- Dropdown/select chevrons, accordion chevrons, breadcrumb separators
- Table row action icons
- Sidebar nav icons (already a consistent system via PatientSidebar)
- Loader spinners (`Loader2`)
- Theme toggle icon (memory: must stay plain grey, no background)
- shadcn primitives (`components/ui/*`) — these are vendored components; modifying them breaks every consumer

This split is what "standardize the icons" actually means in practice — the homepage Marketplace section *itself* uses inline `MapPin`/`Clock` for the same reason. Applying the tinted-square only to the same *category* of icons (decorative/feature) is what creates visual unison.

## Step 3 — Apply IconBadge across the site

Public/marketing surfaces:
- `HeroSection`, `HowItWorksSection`, `ServicesSection`, `StatsSection`, `CTASection`, `AssistantBanner`, `EmergencyBanner`
- `Header.tsx` Solutions dropdown items (currently uses bespoke `iconBg` colors — replace with primary/secondary variants)
- `Footer.tsx` contact rows (Mail, Phone)
- `pages/About.tsx`, `pages/Press.tsx`, `pages/ApiDocs.tsx`, `pages/Marketplace.tsx` (facility/category tiles), `pages/ReferralLeaderboard.tsx`, `pages/TrackReferral.tsx`

Authenticated surfaces:
- Patient: `PatientDashboard` module tiles, `DashboardWallet` quick actions, `DashboardRecords` empty states, `DashboardReferrals`, `DashboardCareRequests`, `DashboardAssistant`
- Provider: `ProviderDashboard` tabs, `ProviderAppointments`, `ProviderServices`, `ProviderAvailability`, `ProviderPatientHealth`, `ProviderReferralSection`
- xPA: `XPAQueueDashboard*`, `XPAConsultation*`, `XPAVitalsEntry`, `XPAPrescriptionWallet`, `XPAHmoPreAuth`, `XPAProviderSettings`, `XPAChatPopup`
- Wallet: `WalletBalanceCard`, `WalletQuickActions`, `WalletSavingsGoals`, `WalletFixedSavings`, `WalletOnboarding`, `WalletServiceStatus`, `WalletTransactions`
- Admin: `AdminDashboard`, `AdminUserManagement`, `AdminApiPartners`, `AdminPayouts`
- EHR Trust dashboard

Replacements use IconBadge with appropriate `variant` (primary for facility-style, secondary for product/service-style), preserving the existing icon choice.

## Step 4 — Replace emoji with lucide

`XPAChatPopup.tsx` and `WalletSavingsGoals.tsx` currently use emoji in a few places. Swap to lucide icons rendered inside `IconBadge` so they conform.

## Step 5 — Guardrails

- Do NOT modify files under `src/components/ui/*` (shadcn primitives).
- Do NOT modify `ThemeToggle` (locked by memory).
- Do NOT modify `DashboardFAB` (locked by memory — bottom-right LayoutDashboard FAB).
- Do NOT touch animated SVG illustrations in `HowItWorksSection` (locked by memory — animated SVGs, not static icons).
- Auth pages stay light-mode (memory) — IconBadge must not introduce dark-mode-only styles there.

## Verification

After edits, screenshot the home page, About, Marketplace, patient dashboard, provider dashboard, xPA, wallet, and admin to confirm visual unison and no broken layouts. Fix any spacing regressions.

## Technical notes

- IconBadge will accept `icon: LucideIcon` (the component, not an element) plus `variant`, `size`, `className` props; renders `<div class="..."><Icon class="..." /></div>`.
- All styling uses semantic tokens (`bg-primary/10`, `text-primary`, etc.) — the `dark:bg-[#000ec3]` / `dark:text-white` overrides match the current convention used in `ProvidersSection`.
- Roughly 40-50 component files touched; no business logic changes.
