import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

// Get allowed origin from environment or default to production domain
const ALLOWED_ORIGINS = [
  "https://tyzhxudshozfecgpbift.lovable.app",
  "https://imisihealth.com",
  "http://localhost:5173",
  "http://localhost:8080"
];

function getCorsHeaders(origin: string | null) {
  const allowedOrigin = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Credentials": "true",
  };
}

interface UpdateStatusRequest {
  providerId: string;
  newStatus: "approved" | "rejected";
  notes?: string;
}

// HTML escape function to prevent injection attacks
function escapeHtml(text: string): string {
  const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return text.replace(/[&<>"']/g, (char) => htmlEscapes[char] || char);
}

const handler = async (req: Request): Promise<Response> => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    // Get the authorization header to verify the user is authenticated
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    // Create Supabase client with auth header for user verification
    const supabaseAuth = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    // Get the authenticated user
    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    // Create service role client for database operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user is an admin using the has_role function
    const { data: isAdmin, error: roleError } = await supabaseAdmin.rpc('has_role', {
      _user_id: user.id,
      _role: 'admin'
    });

    if (roleError || !isAdmin) {
      console.error("Admin check failed:", roleError);
      throw new Error("Unauthorized - Admin access required");
    }

    const { providerId, newStatus, notes }: UpdateStatusRequest = await req.json();

    if (!providerId || !newStatus) {
      throw new Error("Missing required fields: providerId and newStatus");
    }

    if (!["approved", "rejected"].includes(newStatus)) {
      throw new Error("Invalid status. Must be 'approved' or 'rejected'");
    }

    // Get the provider details before updating
    const { data: provider, error: providerError } = await supabaseAdmin
      .from("providers")
      .select("*, user_id")
      .eq("id", providerId)
      .single();

    if (providerError || !provider) {
      console.error("Provider fetch error:", providerError);
      throw new Error("Provider not found");
    }

    // Get the user's email from auth.users
    const { data: authUser, error: authUserError } = await supabaseAdmin.auth.admin.getUserById(provider.user_id);
    
    if (authUserError || !authUser?.user) {
      console.error("Auth user fetch error:", authUserError);
      throw new Error("Could not fetch user email");
    }

    const userEmail = authUser.user.email;

    // Update the provider status
    const { error: updateError } = await supabaseAdmin
      .from("providers")
      .update({
        verification_status: newStatus,
        verification_notes: notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", providerId);

    if (updateError) {
      console.error("Update error:", updateError);
      throw new Error("Failed to update provider status");
    }

    console.log(`Provider ${providerId} status updated to ${newStatus}`);

    // Send email notification if Resend API key is configured
    if (resendApiKey && userEmail) {
      try {
        const resend = new Resend(resendApiKey);

        const statusText = newStatus === "approved" ? "Approved" : "Rejected";
        const statusColor = newStatus === "approved" ? "#16a34a" : "#dc2626";
        const statusMessage = newStatus === "approved"
          ? "Congratulations! Your provider application has been approved. You can now access all provider features on IMISI Health."
          : "Unfortunately, your provider application has been rejected.";

        // Sanitize user-provided content to prevent HTML injection
        const safeProviderName = escapeHtml(provider.full_name);
        const safeNotes = notes ? escapeHtml(notes) : null;

        const emailHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #0891b2; margin-bottom: 5px;">IMISI Health</h1>
              <p style="color: #666; margin: 0;">Provider Application Update</p>
            </div>
            
            <div style="background-color: #f8fafc; border-radius: 8px; padding: 30px; margin-bottom: 20px;">
              <h2 style="margin-top: 0;">Hello ${safeProviderName},</h2>
              
              <div style="background-color: ${statusColor}15; border-left: 4px solid ${statusColor}; padding: 15px; margin: 20px 0;">
                <p style="margin: 0; font-weight: bold; color: ${statusColor};">
                  Application Status: ${statusText}
                </p>
              </div>
              
              <p>${statusMessage}</p>
              
              ${safeNotes ? `
              <div style="background-color: #fff; border: 1px solid #e2e8f0; border-radius: 4px; padding: 15px; margin-top: 20px;">
                <p style="margin: 0 0 5px 0; font-weight: bold; color: #666;">Notes from the review team:</p>
                <p style="margin: 0;">${safeNotes}</p>
              </div>
              ` : ''}
              
              ${newStatus === "rejected" ? `
              <p style="margin-top: 20px;">
                If you believe this decision was made in error or would like to submit additional documentation, 
                please contact our support team for assistance.
              </p>
              ` : ''}
            </div>
            
            <div style="text-align: center; color: #666; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0;">© ${new Date().getFullYear()} IMISI Health. All rights reserved.</p>
              <p style="margin: 5px 0 0 0;">This is an automated notification. Please do not reply to this email.</p>
            </div>
          </body>
          </html>
        `;

        const emailResponse = await resend.emails.send({
          from: "IMISI Health <contact@imisihealth.com>",
          to: [userEmail],
          subject: `Provider Application ${statusText} - IMISI Health`,
          html: emailHtml,
        });

        console.log("Email sent successfully:", emailResponse);
      } catch (emailError: any) {
        console.error("Failed to send email:", emailError);
        // Don't throw - email failure shouldn't prevent status update
      }
    } else {
      console.log("Email notification skipped - Resend API key not configured or no user email");
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Provider status updated to ${newStatus}` 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in update-provider-status function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: error.message.includes("Unauthorized") ? 401 : 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
