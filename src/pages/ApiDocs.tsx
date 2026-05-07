import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Copy, Check, Search, FileText, CalendarPlus,
  Shield, Zap, Globe, Webhook, BookOpen, Code2, Database,
  AlertTriangle, ArrowRight, Ambulance
} from "lucide-react";
import IconBadge from "@/components/ui/IconBadge";

const BASE_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/marketplace-api`;

const CodeBlock = ({ code, language = "bash" }: { code: string; language?: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="relative group">
      <pre className="bg-muted/80 dark:bg-muted/40 rounded-lg p-4 overflow-x-auto text-xs sm:text-sm font-mono text-foreground border border-border/50">
        <code>{code}</code>
      </pre>
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={handleCopy}
      >
        {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
};

const ParamTable = ({ params }: { params: { name: string; type: string; required: boolean; desc: string; default?: string }[] }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm border-collapse">
      <thead>
        <tr className="border-b border-border">
          <th className="text-left py-2 pr-4 font-medium text-foreground">Parameter</th>
          <th className="text-left py-2 pr-4 font-medium text-foreground">Type</th>
          <th className="text-left py-2 pr-4 font-medium text-foreground">Required</th>
          <th className="text-left py-2 font-medium text-foreground">Description</th>
        </tr>
      </thead>
      <tbody>
        {params.map((p) => (
          <tr key={p.name} className="border-b border-border/50">
            <td className="py-2 pr-4 font-mono text-xs">{p.name}</td>
            <td className="py-2 pr-4"><Badge variant="outline" className="text-[10px]">{p.type}</Badge></td>
            <td className="py-2 pr-4">{p.required ? <Badge className="bg-red-100 text-red-700 text-[10px]">Required</Badge> : <span className="text-muted-foreground text-xs">Optional{p.default ? ` (${p.default})` : ""}</span>}</td>
            <td className="py-2 text-muted-foreground">{p.desc}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const SectionHeading = ({ icon: Icon, title }: { icon: any; title: string }) => (
  <div className="flex items-center gap-3 text-lg font-semibold text-foreground">
    <IconBadge icon={Icon} variant="primary" size="sm" />
    {title}
  </div>
);

const ApiDocs = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border/50 bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-4 mb-4">
            <Button variant="outline" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">imisi Health Marketplace API</h1>
              <p className="text-muted-foreground">B2B API for healthcare provider search, details, and booking</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Badge className="bg-green-100 text-green-700"><Globe className="w-3 h-3 mr-1" />REST API</Badge>
            <Badge className="bg-blue-100 text-blue-700"><Shield className="w-3 h-3 mr-1" />API Key Auth</Badge>
            <Badge className="bg-purple-100 text-purple-700"><Zap className="w-3 h-3 mr-1" />Rate Limited</Badge>
            <Badge className="bg-orange-100 text-orange-700"><Webhook className="w-3 h-3 mr-1" />Webhooks</Badge>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-4xl space-y-8">

        {/* Table of Contents */}
        <Card>
          <CardHeader>
            <SectionHeading icon={BookOpen} title="Table of Contents" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              {[
                { label: "1. Overview & Integration Flow", anchor: "#overview" },
                { label: "2. Authentication", anchor: "#auth" },
                { label: "3. Base URL & Request Format", anchor: "#base-url" },
                { label: "4. Data Schema — Provider Types", anchor: "#schema" },
                { label: "5. Endpoints Reference", anchor: "#endpoints" },
                { label: "6. Rate Limiting", anchor: "#rate-limiting" },
                { label: "7. Webhooks", anchor: "#webhooks" },
                { label: "8. Error Handling", anchor: "#errors" },
                { label: "9. Full Integration Examples", anchor: "#examples" },
                { label: "10. Support", anchor: "#support" },
              ].map((item) => (
                <a key={item.anchor} href={item.anchor} className="text-primary hover:underline flex items-center gap-1.5">
                  <ArrowRight className="w-3 h-3" />
                  {item.label}
                </a>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 1. Overview & Integration Flow */}
        <Card id="overview">
          <CardHeader>
            <SectionHeading icon={Ambulance} title="1. Overview & Integration Flow" />
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              The imisi Health Marketplace API gives your application access to a <strong className="text-foreground">verified database of 1,800+ Nigerian healthcare providers</strong> — hospitals, doctors, pharmacies, labs, and more. Use it to let your users find nearby facilities, view details, and book appointments programmatically.
            </p>

            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              <p className="font-medium text-foreground mb-3">Typical Integration Flow (e.g. Emergency Response App)</p>
              <div className="space-y-3">
                {[
                  { step: "1", title: "User triggers emergency", desc: "Your app captures the user's GPS coordinates." },
                  { step: "2", title: "Search nearby providers", desc: "Call GET /search with lat, lng, and optional type filter (e.g. 'hospital')." },
                  { step: "3", title: "Display results", desc: "Show the list of nearby facilities with distance, name, type, and phone." },
                  { step: "4", title: "User selects a facility", desc: "Call GET /details with the provider_id to fetch services, hours, and ratings." },
                  { step: "5", title: "Book appointment", desc: "Call POST /booking with patient info and desired time slot." },
                  { step: "6", title: "Receive status updates", desc: "Your webhook endpoint receives real-time updates when the booking is confirmed/cancelled." },
                ].map((s) => (
                  <div key={s.step} className="flex gap-3">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">{s.step}</div>
                    <div>
                      <span className="font-medium text-foreground">{s.title}</span>
                      <span className="text-muted-foreground"> — {s.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Authentication */}
        <Card id="auth">
          <CardHeader>
            <SectionHeading icon={Shield} title="2. Authentication" />
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>All API requests must include your partner API key in the <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">x-api-key</code> header.</p>
            <ParamTable params={[
              { name: "x-api-key", type: "header", required: true, desc: "Your unique partner API key provided during onboarding" },
            ]} />
            <CodeBlock code={`// Every request must include this header
x-api-key: your_64_char_hex_api_key_here`} />
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
              <p className="text-amber-800 dark:text-amber-300 text-xs">
                <strong>⚠️ Security:</strong> Keep your API key secret. Never expose it in client-side code or public repositories. Route all API calls through your backend server.
              </p>
            </div>
            <p>Invalid or missing keys return <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">401</code> (missing) or <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">403</code> (invalid/inactive).</p>
          </CardContent>
        </Card>

        {/* 3. Base URL */}
        <Card id="base-url">
          <CardHeader>
            <SectionHeading icon={Globe} title="3. Base URL & Request Format" />
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <div className="bg-muted/60 rounded-lg p-4 font-mono text-xs break-all">
              <span className="text-muted-foreground">Base URL: </span>
              <span className="text-foreground font-semibold">{BASE_URL}</span>
            </div>
            <div className="space-y-2">
              <p className="font-medium text-foreground">Request format:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Search & Details:</strong> <code className="bg-muted px-1 rounded text-xs font-mono">GET</code> with query parameters (e.g. <code className="bg-muted px-1 rounded text-xs font-mono">?endpoint=search&lat=6.5&lng=3.3</code>)</li>
                <li><strong>Booking:</strong> <code className="bg-muted px-1 rounded text-xs font-mono">POST</code> with JSON body and <code className="bg-muted px-1 rounded text-xs font-mono">Content-Type: application/json</code></li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-medium text-foreground">All responses follow this structure:</p>
              <CodeBlock language="json" code={`{
  "ok": true,          // boolean — was the request successful?
  "error": "...",      // string — only present when ok=false
  "details": { ... },  // object — field-level validation errors (on 400)
  // ...endpoint-specific data
}`} />
            </div>
          </CardContent>
        </Card>

        {/* 4. Data Schema */}
        <Card id="schema">
          <CardHeader>
            <SectionHeading icon={Database} title="4. Data Schema — Provider Types & Fields" />
          </CardHeader>
          <CardContent className="space-y-5 text-sm text-muted-foreground">
            <div>
              <p className="font-medium text-foreground mb-3">Provider Types</p>
              <p className="mb-3">When searching, you can filter by <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">type</code>. These are the valid values:</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 pr-4 font-medium text-foreground">Type Value</th>
                      <th className="text-left py-2 font-medium text-foreground">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { type: "doctor", desc: "Individual medical practitioners and clinics" },
                      { type: "hospital", desc: "Hospitals and medical centers" },
                      { type: "pharmacy", desc: "Pharmacies and drug dispensaries" },
                      { type: "lab", desc: "Diagnostic and medical laboratories" },
                      { type: "caregiver", desc: "Home care and nursing services" },
                      { type: "chemist", desc: "Chemist shops and drugstores" },
                      { type: "others", desc: "Other healthcare service providers" },
                    ].map((t) => (
                      <tr key={t.type} className="border-b border-border/50">
                        <td className="py-2 pr-4 font-mono text-xs text-foreground">{t.type}</td>
                        <td className="py-2">{t.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <p className="font-medium text-foreground mb-3">Provider Object (from Search)</p>
              <CodeBlock language="json" code={`{
  "id": "550e8400-e29b-41d4-a716-446655440000",  // UUID — use this for /details and /booking
  "source": "verified_db",                         // always "verified_db"
  "name": "Lagos University Teaching Hospital",     // facility or practitioner name
  "type": "hospital",                               // one of the types above
  "address": "Idi-Araba, Surulere, Lagos",          // physical address
  "phone": "+2341234567890",                        // contact phone number
  "distance_km": 3.25                               // distance from your search coordinates
}`} />
            </div>

            <div>
              <p className="font-medium text-foreground mb-3">Provider Object (from Details)</p>
              <CodeBlock language="json" code={`{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Dr. Adaeze Okoro",
  "type": "doctor",
  "address": "Victoria Island, Lagos",
  "phone": "+2341234567890",
  "coordinates": { "lat": 6.4281, "lng": 3.4219 },  // GPS — null if not set
  "available_hours": {
    "monday": { "start": "09:00", "end": "17:00" },
    "tuesday": { "start": "09:00", "end": "17:00" },
    "wednesday": { "start": "09:00", "end": "17:00" },
    "thursday": { "start": "09:00", "end": "17:00" },
    "friday": { "start": "09:00", "end": "17:00" }
  },
  "rating": 4.7,          // average rating (1-5), null if no reviews
  "review_count": 23,     // total number of reviews
  "services": [
    {
      "id": "uuid",
      "service_name": "General Consultation",
      "description": "Standard medical consultation",
      "price": 5000,             // in minor unit of currency
      "currency": "NGN",
      "duration_minutes": 30
    }
  ]
}`} />
            </div>

            <div>
              <p className="font-medium text-foreground mb-3">Booking Object (from Booking)</p>
              <CodeBlock language="json" code={`{
  "id": "booking-uuid-here",
  "status": "pending",          // initial status is always "pending"
  "date": "2026-04-20",
  "time": "10:00",
  "provider_name": "Dr. Adaeze Okoro",
  "patient_name": "John Doe"
}`} />
            </div>

            <div>
              <p className="font-medium text-foreground mb-3">Booking Status Lifecycle</p>
              <div className="bg-muted/40 rounded-lg p-4 font-mono text-xs">
                <p>pending → confirmed → completed</p>
                <p>pending → cancelled</p>
                <p>confirmed → cancelled</p>
                <p>confirmed → rescheduled → confirmed</p>
                <p>confirmed → no_show</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 5. Endpoints */}
        <div id="endpoints">
          <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
            <Code2 className="w-5 h-5 text-primary" />
            5. Endpoints Reference
          </h2>
          <Tabs defaultValue="search" className="mb-0">
            <TabsList className="grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="search" className="gap-1.5"><Search className="w-3.5 h-3.5" />Search</TabsTrigger>
              <TabsTrigger value="details" className="gap-1.5"><FileText className="w-3.5 h-3.5" />Details</TabsTrigger>
              <TabsTrigger value="booking" className="gap-1.5"><CalendarPlus className="w-3.5 h-3.5" />Booking</TabsTrigger>
            </TabsList>

            {/* Search */}
            <TabsContent value="search">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Badge className="bg-green-100 text-green-700">GET</Badge>
                    <CardTitle className="text-lg font-mono">?endpoint=search</CardTitle>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Search for nearby verified healthcare providers by GPS coordinates.</p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <ParamTable params={[
                    { name: "lat", type: "number", required: true, desc: "Latitude (-90 to 90)" },
                    { name: "lng", type: "number", required: true, desc: "Longitude (-180 to 180)" },
                    { name: "radius_km", type: "number", required: false, desc: "Search radius in km (1-500)", default: "50" },
                    { name: "type", type: "string", required: false, desc: "Filter by provider type (see Data Schema section)" },
                    { name: "limit", type: "number", required: false, desc: "Results per page (1-100)", default: "20" },
                    { name: "offset", type: "number", required: false, desc: "Pagination offset for next page", default: "0" },
                  ]} />
                  <div>
                    <p className="text-sm font-medium mb-2">Example Request</p>
                    <CodeBlock code={`curl -H "x-api-key: YOUR_API_KEY" \\
  "${BASE_URL}?endpoint=search&lat=6.5244&lng=3.3792&radius_km=25&type=hospital&limit=10"`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Response Schema</p>
                    <CodeBlock language="json" code={`{
  "ok": true,
  "total": 42,          // total matching providers (before pagination)
  "limit": 10,          // your requested limit
  "offset": 0,          // your requested offset
  "providers": [        // array of Provider objects (see Data Schema)
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "source": "verified_db",
      "name": "Lagos University Teaching Hospital",
      "type": "hospital",
      "address": "Idi-Araba, Surulere, Lagos",
      "phone": "+2341234567890",
      "distance_km": 3.25
    }
  ]
}`} />
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                    <p className="text-blue-800 dark:text-blue-300 text-xs">
                      <strong>💡 Pagination:</strong> To get the next page, increase <code className="bg-blue-100 dark:bg-blue-900/40 px-1 rounded">offset</code> by <code className="bg-blue-100 dark:bg-blue-900/40 px-1 rounded">limit</code>. When <code className="bg-blue-100 dark:bg-blue-900/40 px-1 rounded">offset + limit ≥ total</code>, you've reached the last page.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Details */}
            <TabsContent value="details">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Badge className="bg-green-100 text-green-700">GET</Badge>
                    <CardTitle className="text-lg font-mono">?endpoint=details</CardTitle>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Get full details for a specific provider including services, ratings, and availability.</p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <ParamTable params={[
                    { name: "provider_id", type: "uuid", required: true, desc: "The provider's UUID from search results" },
                  ]} />
                  <div>
                    <p className="text-sm font-medium mb-2">Example Request</p>
                    <CodeBlock code={`curl -H "x-api-key: YOUR_API_KEY" \\
  "${BASE_URL}?endpoint=details&provider_id=550e8400-e29b-41d4-a716-446655440000"`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Response Schema</p>
                    <CodeBlock language="json" code={`{
  "ok": true,
  "provider": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Dr. Adaeze Okoro",
    "type": "doctor",
    "address": "Victoria Island, Lagos",
    "phone": "+2341234567890",
    "coordinates": { "lat": 6.4281, "lng": 3.4219 },
    "available_hours": {
      "monday": { "start": "09:00", "end": "17:00" },
      "friday": { "start": "09:00", "end": "17:00" }
    },
    "rating": 4.7,
    "review_count": 23,
    "services": [
      {
        "id": "service-uuid",
        "service_name": "General Consultation",
        "description": "Standard medical consultation",
        "price": 5000,
        "currency": "NGN",
        "duration_minutes": 30
      }
    ]
  }
}`} />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Booking */}
            <TabsContent value="booking">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Badge className="bg-blue-100 text-blue-700">POST</Badge>
                    <CardTitle className="text-lg font-mono">?endpoint=booking</CardTitle>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Create a booking with a verified provider on behalf of your user.</p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <p className="text-sm text-muted-foreground">Send a JSON body with <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">Content-Type: application/json</code>.</p>
                  <ParamTable params={[
                    { name: "provider_id", type: "uuid", required: true, desc: "Provider UUID from search/details" },
                    { name: "patient_name", type: "string", required: true, desc: "Patient's full name (1-255 chars)" },
                    { name: "patient_phone", type: "string", required: true, desc: "Patient's phone number (7-20 chars)" },
                    { name: "appointment_date", type: "YYYY-MM-DD", required: true, desc: "Desired date (e.g. 2026-04-20)" },
                    { name: "appointment_time", type: "HH:MM", required: true, desc: "Desired time in 24h format (e.g. 14:30)" },
                    { name: "service_type", type: "string", required: false, desc: "Type of service requested (max 100 chars)" },
                    { name: "notes", type: "string", required: false, desc: "Additional notes (max 1000 chars)" },
                    { name: "partner_reference", type: "string", required: false, desc: "Your internal reference ID for tracking (max 255 chars)" },
                  ]} />
                  <div>
                    <p className="text-sm font-medium mb-2">Example Request</p>
                    <CodeBlock code={`curl -X POST \\
  -H "x-api-key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "provider_id": "550e8400-e29b-41d4-a716-446655440000",
    "patient_name": "John Doe",
    "patient_phone": "+2348012345678",
    "appointment_date": "2026-04-20",
    "appointment_time": "10:00",
    "service_type": "Emergency Consultation",
    "notes": "Patient reports chest pain",
    "partner_reference": "EMR-2026-00123"
  }' \\
  "${BASE_URL}?endpoint=booking"`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Response Schema</p>
                    <CodeBlock language="json" code={`{
  "ok": true,
  "booking": {
    "id": "booking-uuid-here",
    "status": "pending",
    "date": "2026-04-20",
    "time": "10:00",
    "provider_name": "Dr. Adaeze Okoro",
    "patient_name": "John Doe"
  }
}`} />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* 6. Rate Limiting */}
        <Card id="rate-limiting">
          <CardHeader>
            <SectionHeading icon={Zap} title="6. Rate Limiting" />
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Each partner has a per-minute rate limit (default: 60 req/min). These headers appear on every response:</p>
            <ParamTable params={[
              { name: "X-RateLimit-Limit", type: "header", required: false, desc: "Maximum requests per minute for your key" },
              { name: "X-RateLimit-Remaining", type: "header", required: false, desc: "Remaining requests in current window" },
              { name: "X-RateLimit-Reset", type: "header", required: false, desc: "Seconds until rate limit resets" },
            ]} />
            <p>When exceeded, returns <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">429 Too Many Requests</code> with a <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">Retry-After</code> header.</p>
          </CardContent>
        </Card>

        {/* 7. Webhooks */}
        <Card id="webhooks">
          <CardHeader>
            <SectionHeading icon={Webhook} title="7. Webhooks" />
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>Receive real-time booking status updates. Provide a webhook URL during onboarding and we'll POST events to it.</p>

            <div>
              <p className="text-sm font-medium text-foreground mb-2">Webhook Events</p>
              <div className="flex flex-wrap gap-2">
                {["booking.confirmed", "booking.cancelled", "booking.completed", "booking.rescheduled", "booking.no_show"].map((e) => (
                  <Badge key={e} variant="outline" className="font-mono text-xs">{e}</Badge>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-foreground mb-2">Webhook Headers</p>
              <ParamTable params={[
                { name: "X-Webhook-Signature", type: "header", required: true, desc: "HMAC-SHA256 hex digest of the raw body using your webhook secret" },
                { name: "X-Webhook-Event", type: "header", required: true, desc: "The event type (e.g. booking.confirmed)" },
                { name: "Content-Type", type: "header", required: true, desc: "application/json" },
              ]} />
            </div>

            <div>
              <p className="text-sm font-medium text-foreground mb-2">Webhook Payload Schema</p>
              <CodeBlock language="json" code={`{
  "event": "booking.confirmed",
  "timestamp": "2026-04-14T10:30:00.000Z",
  "data": {
    "booking_id": "uuid-here",
    "status": "confirmed",
    "previous_status": "pending",
    "appointment_date": "2026-04-20",
    "appointment_time": "10:00",
    "provider_name": "Dr. Adaeze Okoro",
    "patient_name": "John Doe",
    "patient_phone": "+2348012345678",
    "partner_reference": "EMR-2026-00123"
  }
}`} />
            </div>

            <div>
              <p className="text-sm font-medium text-foreground mb-2">Verifying Signatures (Node.js)</p>
              <CodeBlock language="javascript" code={`const crypto = require('crypto');

function verifyWebhook(rawBody, signature, secret) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  );
}

// In your Express handler:
app.post('/webhook/imisi', (req, res) => {
  const sig = req.headers['x-webhook-signature'];
  if (!verifyWebhook(req.rawBody, sig, process.env.IMISI_WEBHOOK_SECRET)) {
    return res.status(401).send('Invalid signature');
  }
  const { event, data } = req.body;
  console.log(\`Booking \${data.booking_id} is now \${data.status}\`);
  res.status(200).send('OK');
});`} />
            </div>
          </CardContent>
        </Card>

        {/* 8. Error Handling */}
        <Card id="errors">
          <CardHeader>
            <SectionHeading icon={AlertTriangle} title="8. Error Handling" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 pr-4 font-medium text-foreground">Status</th>
                    <th className="text-left py-2 pr-4 font-medium text-foreground">Meaning</th>
                    <th className="text-left py-2 font-medium text-foreground">What to do</th>
                  </tr>
                </thead>
                <tbody className="text-sm text-muted-foreground">
                  {[
                    { code: "200", meaning: "Success", action: "Parse the response body" },
                    { code: "400", meaning: "Invalid parameters", action: "Check the 'details' field for which params failed validation" },
                    { code: "401", meaning: "Missing API key", action: "Add x-api-key header to your request" },
                    { code: "403", meaning: "Invalid/inactive key or endpoint not allowed", action: "Verify your key is correct and active" },
                    { code: "404", meaning: "Unknown endpoint", action: "Use ?endpoint=search, details, or booking" },
                    { code: "405", meaning: "Wrong HTTP method", action: "Use GET for search/details, POST for booking" },
                    { code: "429", meaning: "Rate limit exceeded", action: "Wait for Retry-After seconds, then retry" },
                    { code: "500", meaning: "Internal server error", action: "Retry after a short delay; contact support if persistent" },
                  ].map((e) => (
                    <tr key={e.code} className="border-b border-border/50">
                      <td className="py-2 pr-4 font-mono text-xs text-foreground">{e.code}</td>
                      <td className="py-2 pr-4">{e.meaning}</td>
                      <td className="py-2">{e.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-2">Error Response Example</p>
              <CodeBlock language="json" code={`{
  "ok": false,
  "error": "Invalid parameters",
  "details": {
    "lat": ["Required"],
    "lng": ["Expected number, received nan"]
  }
}`} />
            </div>
          </CardContent>
        </Card>

        {/* 9. Full Integration Examples */}
        <Card id="examples">
          <CardHeader>
            <SectionHeading icon={Code2} title="9. Full Integration Examples" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Tabs defaultValue="javascript">
              <TabsList className="mb-4">
                <TabsTrigger value="javascript">JavaScript / Node.js</TabsTrigger>
                <TabsTrigger value="python">Python</TabsTrigger>
              </TabsList>

              <TabsContent value="javascript" className="space-y-4">
                <p className="text-sm text-muted-foreground">Complete emergency facility finder — search, get details, and book:</p>
                <CodeBlock language="javascript" code={`const API_KEY = process.env.IMISI_API_KEY;
const BASE = "${BASE_URL}";

// Helper function
async function imisiAPI(endpoint, params = {}, method = "GET", body = null) {
  const url = new URL(BASE);
  url.searchParams.set("endpoint", endpoint);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const options = {
    method,
    headers: { "x-api-key": API_KEY, "Content-Type": "application/json" },
  };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(url.toString(), options);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "API request failed");
  return data;
}

// Step 1: Find nearby hospitals
async function findNearbyHospitals(lat, lng, radiusKm = 25) {
  const result = await imisiAPI("search", {
    lat, lng, radius_km: radiusKm, type: "hospital", limit: 10
  });
  console.log(\`Found \${result.total} hospitals within \${radiusKm}km\`);
  return result.providers;
}

// Step 2: Get facility details
async function getProviderDetails(providerId) {
  const result = await imisiAPI("details", { provider_id: providerId });
  return result.provider;
}

// Step 3: Book an appointment
async function bookAppointment(providerId, patient, date, time) {
  const result = await imisiAPI("booking", {}, "POST", {
    provider_id: providerId,
    patient_name: patient.name,
    patient_phone: patient.phone,
    appointment_date: date,
    appointment_time: time,
    service_type: "Emergency Consultation",
    partner_reference: \`EMR-\${Date.now()}\`
  });
  console.log(\`Booking created: \${result.booking.id}\`);
  return result.booking;
}

// Full flow
async function handleEmergency(userLat, userLng, patientInfo) {
  // 1. Find closest hospital
  const hospitals = await findNearbyHospitals(userLat, userLng, 25);
  if (hospitals.length === 0) throw new Error("No hospitals found nearby");

  // 2. Get details of the closest one
  const closest = hospitals[0];
  const details = await getProviderDetails(closest.id);
  console.log(\`Closest: \${details.name} (\${closest.distance_km}km away)\`);

  // 3. Book immediately
  const today = new Date().toISOString().split("T")[0];
  const now = new Date().toTimeString().slice(0, 5);
  const booking = await bookAppointment(closest.id, patientInfo, today, now);

  return { hospital: details, booking };
}

// Usage
handleEmergency(6.5244, 3.3792, {
  name: "John Doe",
  phone: "+2348012345678"
}).then(console.log);`} />
              </TabsContent>

              <TabsContent value="python" className="space-y-4">
                <p className="text-sm text-muted-foreground">Complete example using Python requests:</p>
                <CodeBlock language="python" code={`import requests
import os
from datetime import datetime

API_KEY = os.environ["IMISI_API_KEY"]
BASE_URL = "${BASE_URL}"
HEADERS = {"x-api-key": API_KEY, "Content-Type": "application/json"}


def search_providers(lat, lng, radius_km=25, provider_type=None, limit=20):
    """Search for nearby healthcare providers."""
    params = {
        "endpoint": "search",
        "lat": lat,
        "lng": lng,
        "radius_km": radius_km,
        "limit": limit,
    }
    if provider_type:
        params["type"] = provider_type

    resp = requests.get(BASE_URL, headers=HEADERS, params=params)
    resp.raise_for_status()
    data = resp.json()
    if not data["ok"]:
        raise Exception(data.get("error", "Search failed"))
    return data


def get_provider_details(provider_id):
    """Get full details for a provider."""
    params = {"endpoint": "details", "provider_id": provider_id}
    resp = requests.get(BASE_URL, headers=HEADERS, params=params)
    resp.raise_for_status()
    data = resp.json()
    if not data["ok"]:
        raise Exception(data.get("error", "Details failed"))
    return data["provider"]


def book_appointment(provider_id, patient_name, patient_phone, date, time,
                     service_type=None, notes=None, partner_ref=None):
    """Book an appointment with a provider."""
    body = {
        "provider_id": provider_id,
        "patient_name": patient_name,
        "patient_phone": patient_phone,
        "appointment_date": date,
        "appointment_time": time,
    }
    if service_type: body["service_type"] = service_type
    if notes: body["notes"] = notes
    if partner_ref: body["partner_reference"] = partner_ref

    resp = requests.post(
        f"{BASE_URL}?endpoint=booking",
        headers=HEADERS,
        json=body
    )
    resp.raise_for_status()
    data = resp.json()
    if not data["ok"]:
        raise Exception(data.get("error", "Booking failed"))
    return data["booking"]


# --- Full emergency flow ---
def handle_emergency(user_lat, user_lng, patient_name, patient_phone):
    # 1. Find hospitals within 25km
    result = search_providers(user_lat, user_lng, radius_km=25, provider_type="hospital")
    hospitals = result["providers"]
    print(f"Found {result['total']} hospitals")

    if not hospitals:
        raise Exception("No hospitals found nearby")

    # 2. Get details of closest
    closest = hospitals[0]
    details = get_provider_details(closest["id"])
    print(f"Closest: {details['name']} ({closest['distance_km']}km)")

    # 3. Book immediately
    now = datetime.now()
    booking = book_appointment(
        provider_id=closest["id"],
        patient_name=patient_name,
        patient_phone=patient_phone,
        date=now.strftime("%Y-%m-%d"),
        time=now.strftime("%H:%M"),
        service_type="Emergency Consultation",
        partner_ref=f"EMR-{int(now.timestamp())}"
    )
    print(f"Booking created: {booking['id']}")
    return {"hospital": details, "booking": booking}


# Usage
result = handle_emergency(6.5244, 3.3792, "John Doe", "+2348012345678")
print(result)`} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* 10. Support */}
        <Card id="support">
          <CardContent className="py-6 text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Need an API key or have questions? Contact <strong className="text-foreground">contact@imisihealth.com</strong>
            </p>
            <p className="text-xs text-muted-foreground">
              API Version 1.0 • Last updated: April 2026
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ApiDocs;
