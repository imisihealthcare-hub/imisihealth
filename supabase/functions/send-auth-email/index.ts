import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

interface ResendEmailResponse {
  id: string;
}

const sendEmail = async (to: string[], subject: string, html: string): Promise<ResendEmailResponse> => {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "imisi Health <no-reply@imisihealth.com>",
      to,
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to send email: ${error}`);
  }

  return response.json();
};



const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Brand colors and styling
const brandColor = "#000ec3";
const logoUrl = "https://tyzhxudshozfecgpbift.supabase.co/storage/v1/object/public/provider-licenses/email-logo.jpg";

interface AuthEmailRequest {
  type: "signup" | "recovery" | "invite" | "magiclink" | "email_change";
  email: string;
  token?: string;
  token_hash?: string;
  redirect_to?: string;
  confirmation_url?: string;
  new_email?: string;
  user_name?: string;
}

const getEmailContent = (type: string, confirmationUrl: string, userName?: string) => {
  const name = userName || "there";
  
  switch (type) {
    case "signup":
      return {
        subject: "Welcome to imisi Health - Verify Your Email",
        heading: "Welcome to imisi Health!",
        body: `Hi ${name},<br><br>Thank you for signing up with imisi Health. Please verify your email address to get started with your healthcare journey.`,
        buttonText: "Verify Email Address",
        footer: "If you didn't create an account with imisi Health, you can safely ignore this email.",
      };
    case "recovery":
      return {
        subject: "Reset Your imisi Health Password",
        heading: "Password Reset Request",
        body: `Hi ${name},<br><br>We received a request to reset your password for your imisi Health account. Click the button below to create a new password.`,
        buttonText: "Reset Password",
        footer: "If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.",
      };
    case "invite":
      return {
        subject: "You're Invited to imisi Health",
        heading: "You've Been Invited!",
        body: `Hi ${name},<br><br>You've been invited to join imisi Health. Click the button below to accept your invitation and set up your account.`,
        buttonText: "Accept Invitation",
        footer: "If you weren't expecting this invitation, you can safely ignore this email.",
      };
    case "magiclink":
      return {
        subject: "Your imisi Health Login Link",
        heading: "Magic Login Link",
        body: `Hi ${name},<br><br>Click the button below to securely log in to your imisi Health account. This link will expire in 1 hour.`,
        buttonText: "Log In to imisi Health",
        footer: "If you didn't request this login link, you can safely ignore this email.",
      };
    case "email_change":
      return {
        subject: "Confirm Your New Email - imisi Health",
        heading: "Email Change Confirmation",
        body: `Hi ${name},<br><br>You requested to change your email address for your imisi Health account. Please confirm this change by clicking the button below.`,
        buttonText: "Confirm Email Change",
        footer: "If you didn't request this email change, please contact our support team immediately.",
      };
    default:
      return {
        subject: "imisi Health Notification",
        heading: "Hello from imisi Health",
        body: `Hi ${name},<br><br>Please click the button below to continue.`,
        buttonText: "Continue",
        footer: "If you weren't expecting this email, you can safely ignore it.",
      };
  }
};

const generateEmailHtml = (content: ReturnType<typeof getEmailContent>, confirmationUrl: string) => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${content.subject}</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 0;">
        <table role="presentation" style="width: 600px; max-width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          <!-- Header with Logo -->
          <tr>
            <td style="padding: 40px 40px 30px; text-align: center; background-color: ${brandColor}; border-radius: 12px 12px 0 0;">
              <img src="${logoUrl}" alt="imisi Health" style="width: 80px; height: auto; margin-bottom: 16px; border-radius: 8px;" />
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 600;">imisi Health</h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px;">
              <h2 style="margin: 0 0 20px; color: #1a1a2e; font-size: 22px; font-weight: 600;">${content.heading}</h2>
              <p style="margin: 0 0 30px; color: #4a4a68; font-size: 16px; line-height: 1.6;">${content.body}</p>
              
              <!-- CTA Button -->
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 20px 0;">
                    <a href="${confirmationUrl}" style="display: inline-block; padding: 16px 40px; background-color: ${brandColor}; color: #ffffff; text-decoration: none; font-size: 16px; font-weight: 600; border-radius: 8px; transition: background-color 0.3s ease;">${content.buttonText}</a>
                  </td>
                </tr>
              </table>
              
              <!-- Alternative Link -->
              <p style="margin: 30px 0 0; color: #6b7280; font-size: 14px; line-height: 1.5;">
                If the button doesn't work, copy and paste this link into your browser:<br>
                <a href="${confirmationUrl}" style="color: ${brandColor}; word-break: break-all;">${confirmationUrl}</a>
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="padding: 30px 40px; background-color: #f8fafc; border-radius: 0 0 12px 12px; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0 0 10px; color: #6b7280; font-size: 13px; line-height: 1.5;">${content.footer}</p>
              <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                © ${new Date().getFullYear()} imisi Health. All rights reserved.<br>
                <a href="https://imisihealth.com" style="color: ${brandColor}; text-decoration: none;">imisihealth.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: AuthEmailRequest = await req.json();
    console.log("Received auth email request:", { type: payload.type, email: payload.email });

    const { type, email, confirmation_url, user_name } = payload;

    if (!email) {
      throw new Error("Email is required");
    }

    // Use the confirmation URL from the payload or construct one
    const confirmationUrl = confirmation_url || "#";
    
    const content = getEmailContent(type, confirmationUrl, user_name);
    const html = generateEmailHtml(content, confirmationUrl);

    console.log("Sending email to:", email, "Type:", type);

    const emailResponse = await sendEmail([email], content.subject, html);

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending auth email:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
