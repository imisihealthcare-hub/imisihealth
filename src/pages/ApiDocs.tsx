import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Copy, Check, Search, FileText, CalendarPlus, Shield, Zap, Globe, Webhook } from "lucide-react";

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
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Quick Start */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">Quick Start</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              All requests require an <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">x-api-key</code> header with your partner API key.
            </p>
            <CodeBlock code={`curl -H "x-api-key: YOUR_API_KEY" \\
  "${BASE_URL}?endpoint=search&lat=6.5244&lng=3.3792&radius_km=50"`} />
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <p className="text-sm text-amber-800 dark:text-amber-300">
                <strong>Base URL:</strong> <code className="text-xs font-mono bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 rounded">{BASE_URL}</code>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Authentication */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Shield className="w-5 h-5" />Authentication</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Include your API key in the <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">x-api-key</code> header on every request.</p>
            <ParamTable params={[
              { name: "x-api-key", type: "header", required: true, desc: "Your unique partner API key provided during onboarding" },
            ]} />
            <p>Invalid or missing keys return <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">401</code> or <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">403</code>.</p>
          </CardContent>
        </Card>

        {/* Rate Limiting */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Zap className="w-5 h-5" />Rate Limiting</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Each partner has a per-minute rate limit (default: 60 requests/minute). The following headers are included in every response:</p>
            <ParamTable params={[
              { name: "X-RateLimit-Limit", type: "header", required: false, desc: "Maximum requests per minute" },
              { name: "X-RateLimit-Remaining", type: "header", required: false, desc: "Remaining requests in current window" },
              { name: "X-RateLimit-Reset", type: "header", required: false, desc: "Seconds until rate limit resets" },
            ]} />
            <p>When exceeded, returns <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">429 Too Many Requests</code> with a <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">Retry-After</code> header.</p>
          </CardContent>
        </Card>

        {/* Endpoints */}
        <Tabs defaultValue="search" className="mb-8">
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
                  { name: "radius_km", type: "number", required: false, desc: "Search radius in km", default: "50" },
                  { name: "type", type: "string", required: false, desc: "Filter by provider type: doctor, hospital, lab, pharmacy, caregiver, chemist, others" },
                  { name: "limit", type: "number", required: false, desc: "Results per page (1-100)", default: "20" },
                  { name: "offset", type: "number", required: false, desc: "Pagination offset", default: "0" },
                ]} />
                <div>
                  <p className="text-sm font-medium mb-2">Example Request</p>
                  <CodeBlock code={`curl -H "x-api-key: YOUR_API_KEY" \\
  "${BASE_URL}?endpoint=search&lat=6.5244&lng=3.3792&radius_km=25&type=hospital&limit=10"`} />
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Example Response</p>
                  <CodeBlock language="json" code={`{
  "ok": true,
  "total": 42,
  "limit": 10,
  "offset": 0,
  "providers": [
    {
      "id": "uuid-here",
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
                  { name: "provider_id", type: "uuid", required: true, desc: "The provider's unique ID from search results" },
                ]} />
                <div>
                  <p className="text-sm font-medium mb-2">Example Request</p>
                  <CodeBlock code={`curl -H "x-api-key: YOUR_API_KEY" \\
  "${BASE_URL}?endpoint=details&provider_id=UUID_HERE"`} />
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Example Response</p>
                  <CodeBlock language="json" code={`{
  "ok": true,
  "provider": {
    "id": "uuid-here",
    "name": "Dr. Adaeze Okoro",
    "type": "doctor",
    "address": "Victoria Island, Lagos",
    "phone": "+2341234567890",
    "coordinates": { "lat": 6.4281, "lng": 3.4219 },
    "available_hours": {
      "monday": { "start": "09:00", "end": "17:00" },
      "tuesday": { "start": "09:00", "end": "17:00" }
    },
    "rating": 4.7,
    "review_count": 23,
    "services": [
      {
        "id": "uuid",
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
                <p className="text-sm text-muted-foreground mt-1">Create a booking appointment with a provider on behalf of a user.</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <ParamTable params={[
                  { name: "provider_id", type: "uuid", required: true, desc: "Provider to book with" },
                  { name: "patient_name", type: "string", required: true, desc: "Patient's full name" },
                  { name: "patient_phone", type: "string", required: true, desc: "Patient's phone number" },
                  { name: "appointment_date", type: "YYYY-MM-DD", required: true, desc: "Desired appointment date" },
                  { name: "appointment_time", type: "HH:MM", required: true, desc: "Desired appointment time (24h)" },
                  { name: "service_type", type: "string", required: false, desc: "Type of service requested" },
                  { name: "notes", type: "string", required: false, desc: "Additional notes (max 1000 chars)" },
                  { name: "partner_reference", type: "string", required: false, desc: "Your internal reference ID for tracking" },
                ]} />
                <div>
                  <p className="text-sm font-medium mb-2">Example Request</p>
                  <CodeBlock code={`curl -X POST \\
  -H "x-api-key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "provider_id": "UUID_HERE",
    "patient_name": "John Doe",
    "patient_phone": "+2348012345678",
    "appointment_date": "2026-04-20",
    "appointment_time": "10:00",
    "service_type": "General Consultation",
    "partner_reference": "YOUR-REF-123"
  }' \\
  "${BASE_URL}?endpoint=booking"`} />
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Example Response</p>
                  <CodeBlock language="json" code={`{
  "ok": true,
  "booking": {
    "id": "uuid-booking-id",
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

        {/* Webhooks */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Webhook className="w-5 h-5" />Webhooks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>Receive real-time notifications when a booking's status changes. Provide a webhook URL during onboarding and we'll POST updates to it.</p>
            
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
                { name: "X-Webhook-Signature", type: "header", required: true, desc: "HMAC-SHA256 hex signature of the request body using your webhook secret" },
                { name: "X-Webhook-Event", type: "header", required: true, desc: "The event type (e.g. booking.confirmed)" },
                { name: "Content-Type", type: "header", required: true, desc: "application/json" },
              ]} />
            </div>

            <div>
              <p className="text-sm font-medium text-foreground mb-2">Example Webhook Payload</p>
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
    "partner_reference": "YOUR-REF-123"
  }
}`} />
            </div>

            <div>
              <p className="text-sm font-medium text-foreground mb-2">Verifying Signatures</p>
              <p className="mb-2">Compute an HMAC-SHA256 of the raw request body using your webhook secret, then compare with the <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">X-Webhook-Signature</code> header:</p>
              <CodeBlock language="javascript" code={`const crypto = require('crypto');

function verifyWebhook(body, signature, secret) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  );
}`} />
            </div>
          </CardContent>
        </Card>

        {/* Error Codes */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">Error Codes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 pr-4 font-medium">Status</th>
                    <th className="text-left py-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="text-muted-foreground">
                  <tr className="border-b border-border/50"><td className="py-2 pr-4 font-mono">400</td><td>Invalid parameters — check the <code className="bg-muted px-1 rounded text-xs">details</code> field</td></tr>
                  <tr className="border-b border-border/50"><td className="py-2 pr-4 font-mono">401</td><td>Missing API key header</td></tr>
                  <tr className="border-b border-border/50"><td className="py-2 pr-4 font-mono">403</td><td>Invalid/inactive API key or endpoint not allowed</td></tr>
                  <tr className="border-b border-border/50"><td className="py-2 pr-4 font-mono">404</td><td>Unknown endpoint</td></tr>
                  <tr className="border-b border-border/50"><td className="py-2 pr-4 font-mono">405</td><td>Wrong HTTP method (e.g. GET on booking)</td></tr>
                  <tr className="border-b border-border/50"><td className="py-2 pr-4 font-mono">429</td><td>Rate limit exceeded — respect <code className="bg-muted px-1 rounded text-xs">Retry-After</code> header</td></tr>
                  <tr><td className="py-2 pr-4 font-mono">500</td><td>Internal server error</td></tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Support */}
        <Card>
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            <p>Need an API key or have questions? Contact <strong className="text-foreground">contact@imisihealth.com</strong></p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ApiDocs;
