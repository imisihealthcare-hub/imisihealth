import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  appointmentId: string;
  type: "confirmation" | "reminder" | "cancellation" | "rescheduled";
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { appointmentId, type = "confirmation" }: NotificationRequest = await req.json();

    if (!appointmentId) {
      throw new Error("Appointment ID is required");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch appointment details
    const { data: appointment, error: appointmentError } = await supabase
      .from("appointments")
      .select("id, appointment_date, appointment_time, service_type, status, notes, patient_notes, patient_id, provider_id")
      .eq("id", appointmentId)
      .single();

    if (appointmentError || !appointment) {
      throw new Error("Appointment not found");
    }

    // Fetch patient details
    const { data: patient, error: patientError } = await supabase
      .from("patients")
      .select("id, full_name, phone_number, user_id")
      .eq("id", appointment.patient_id)
      .single();

    if (patientError || !patient) {
      throw new Error("Patient not found");
    }

    // Fetch provider details
    const { data: provider, error: providerError } = await supabase
      .from("providers")
      .select("id, full_name, provider_type, address, phone_number, user_id")
      .eq("id", appointment.provider_id)
      .single();

    if (providerError || !provider) {
      throw new Error("Provider not found");
    }

    // Get patient's email
    const { data: patientUser } = await supabase.auth.admin.getUserById(patient.user_id);
    const patientEmail = patientUser?.user?.email;

    // Get provider's email
    const { data: providerUser } = await supabase.auth.admin.getUserById(provider.user_id);
    const providerEmail = providerUser?.user?.email;

    const patientName = patient.full_name;
    const providerName = provider.full_name;
    const providerType = provider.provider_type;
    const providerAddress = provider.address;
    const providerPhone = provider.phone_number;
    const appointmentDate = new Date(appointment.appointment_date).toLocaleDateString("en-US", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    });
    const appointmentTime = appointment.appointment_time;
    const serviceType = appointment.service_type || "Consultation";

    const baseStyles = `font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333;`;
    const headerStyle = `background: linear-gradient(135deg, #0077B6 0%, #00A8CC 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;`;
    const contentStyle = `background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;`;

    let patientSubject = "";
    let patientHtml = "";
    let providerSubject = "";
    let providerHtml = "";

    const detailsBlock = `
      <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #0077B6;">
        <h3 style="margin: 0 0 15px 0; color: #0077B6;">Appointment Details</h3>
        <p style="margin: 8px 0;"><strong>📅 Date:</strong> ${appointmentDate}</p>
        <p style="margin: 8px 0;"><strong>🕐 Time:</strong> ${appointmentTime}</p>
        <p style="margin: 8px 0;"><strong>🏥 Service:</strong> ${serviceType}</p>
        ${appointment.patient_notes ? `<p style="margin: 8px 0;"><strong>📝 Patient Notes:</strong> ${appointment.patient_notes}</p>` : ""}
      </div>
    `;

    switch (type) {
      case "confirmation":
        patientSubject = `Appointment Confirmed - ${providerName} on ${appointmentDate}`;
        patientHtml = `
          <div style="${baseStyles}">
            <div style="${headerStyle}">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">✅ Appointment Confirmed</h1>
              <p style="color: #e0f2fe; margin: 10px 0 0 0;">imisi Health</p>
            </div>
            <div style="${contentStyle}">
              <p>Hello <strong>${patientName}</strong>,</p>
              <p>Your appointment has been successfully booked!</p>
              ${detailsBlock}
              <p style="margin: 8px 0;"><strong>👨‍⚕️ Provider:</strong> ${providerName} (${providerType})</p>
              <p style="margin: 8px 0;"><strong>📍 Location:</strong> ${providerAddress}</p>
              <p style="margin: 8px 0;"><strong>📞 Contact:</strong> ${providerPhone}</p>
              <p style="color: #666;">Please arrive 10-15 minutes before your scheduled time.</p>
              <div style="text-align: center; margin-top: 30px;">
                <a href="https://imisihealth.lovable.app/appointments" style="background: #0077B6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">View My Appointments</a>
              </div>
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
              <p style="color: #888; font-size: 12px; text-align: center;">This email was sent by imisi Health.</p>
            </div>
          </div>
        `;

        // Provider notification
        providerSubject = `🔔 New Appointment Request - ${patientName}`;
        providerHtml = `
          <div style="${baseStyles}">
            <div style="background: linear-gradient(135deg, #059669 0%, #10b981 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">🔔 New Appointment Request</h1>
              <p style="color: #d1fae5; margin: 10px 0 0 0;">imisi Health</p>
            </div>
            <div style="${contentStyle}">
              <p>Hello <strong>${providerName}</strong>,</p>
              <p>You have a new appointment request from <strong>${patientName}</strong>.</p>
              ${detailsBlock}
              <p style="margin: 8px 0;"><strong>👤 Patient:</strong> ${patientName}</p>
              <p style="margin: 8px 0;"><strong>📞 Patient Phone:</strong> ${patient.phone_number}</p>
              <p style="color: #666;">Please review and confirm or decline this appointment from your provider dashboard.</p>
              <div style="text-align: center; margin-top: 30px;">
                <a href="https://imisihealth.lovable.app/provider-dashboard/appointments" style="background: #059669; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">View Appointments</a>
              </div>
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
              <p style="color: #888; font-size: 12px; text-align: center;">This email was sent by imisi Health.</p>
            </div>
          </div>
        `;
        break;

      case "reminder":
        patientSubject = `Reminder: Appointment Tomorrow with ${providerName}`;
        patientHtml = `
          <div style="${baseStyles}">
            <div style="${headerStyle}">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">⏰ Appointment Reminder</h1>
              <p style="color: #e0f2fe; margin: 10px 0 0 0;">imisi Health</p>
            </div>
            <div style="${contentStyle}">
              <p>Hello <strong>${patientName}</strong>,</p>
              <p>This is a friendly reminder about your upcoming appointment:</p>
              <div style="background: #fef3c7; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #f59e0b;">
                <h3 style="margin: 0 0 15px 0; color: #92400e;">📋 Appointment Tomorrow</h3>
                <p style="margin: 8px 0;"><strong>📅 Date:</strong> ${appointmentDate}</p>
                <p style="margin: 8px 0;"><strong>🕐 Time:</strong> ${appointmentTime}</p>
                <p style="margin: 8px 0;"><strong>👨‍⚕️ Provider:</strong> ${providerName}</p>
                <p style="margin: 8px 0;"><strong>📍 Location:</strong> ${providerAddress}</p>
              </div>
              <p style="color: #666;">Please remember to bring any relevant medical records.</p>
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
              <p style="color: #888; font-size: 12px; text-align: center;">This email was sent by imisi Health.</p>
            </div>
          </div>
        `;

        providerSubject = `Reminder: Appointment Tomorrow with ${patientName}`;
        providerHtml = `
          <div style="${baseStyles}">
            <div style="background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">⏰ Appointment Reminder</h1>
              <p style="color: #fef3c7; margin: 10px 0 0 0;">imisi Health</p>
            </div>
            <div style="${contentStyle}">
              <p>Hello <strong>${providerName}</strong>,</p>
              <p>You have an appointment tomorrow with <strong>${patientName}</strong>.</p>
              <div style="background: #fef3c7; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #f59e0b;">
                <p style="margin: 8px 0;"><strong>📅 Date:</strong> ${appointmentDate}</p>
                <p style="margin: 8px 0;"><strong>🕐 Time:</strong> ${appointmentTime}</p>
                <p style="margin: 8px 0;"><strong>🏥 Service:</strong> ${serviceType}</p>
              </div>
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
              <p style="color: #888; font-size: 12px; text-align: center;">This email was sent by imisi Health.</p>
            </div>
          </div>
        `;
        break;

      case "cancellation":
        patientSubject = `Appointment Cancelled - ${providerName}`;
        patientHtml = `
          <div style="${baseStyles}">
            <div style="background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">❌ Appointment Cancelled</h1>
              <p style="color: #fee2e2; margin: 10px 0 0 0;">imisi Health</p>
            </div>
            <div style="${contentStyle}">
              <p>Hello <strong>${patientName}</strong>,</p>
              <p>Your appointment has been cancelled.</p>
              <div style="background: #fef2f2; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #dc2626;">
                <p style="margin: 8px 0;"><strong>📅 Date:</strong> ${appointmentDate}</p>
                <p style="margin: 8px 0;"><strong>🕐 Time:</strong> ${appointmentTime}</p>
                <p style="margin: 8px 0;"><strong>👨‍⚕️ Provider:</strong> ${providerName}</p>
              </div>
              <p>If you would like to reschedule, please book a new appointment.</p>
              <div style="text-align: center; margin-top: 30px;">
                <a href="https://imisihealth.lovable.app/appointments" style="background: #0077B6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">Book New Appointment</a>
              </div>
            </div>
          </div>
        `;
        providerSubject = `Appointment Cancelled - ${patientName}`;
        providerHtml = `
          <div style="${baseStyles}">
            <div style="background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">❌ Appointment Cancelled</h1>
              <p style="color: #fee2e2; margin: 10px 0 0 0;">imisi Health</p>
            </div>
            <div style="${contentStyle}">
              <p>Hello <strong>${providerName}</strong>,</p>
              <p>The appointment with <strong>${patientName}</strong> has been cancelled.</p>
              <div style="background: #fef2f2; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #dc2626;">
                <p style="margin: 8px 0;"><strong>📅 Date:</strong> ${appointmentDate}</p>
                <p style="margin: 8px 0;"><strong>🕐 Time:</strong> ${appointmentTime}</p>
                <p style="margin: 8px 0;"><strong>🏥 Service:</strong> ${serviceType}</p>
              </div>
            </div>
          </div>
        `;
        break;

      case "rescheduled":
        patientSubject = `Appointment Rescheduled - ${providerName}`;
        patientHtml = `
          <div style="${baseStyles}">
            <div style="background: linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">🔄 Appointment Rescheduled</h1>
              <p style="color: #ede9fe; margin: 10px 0 0 0;">imisi Health</p>
            </div>
            <div style="${contentStyle}">
              <p>Hello <strong>${patientName}</strong>,</p>
              <p>Your appointment has been rescheduled.</p>
              <div style="background: #f5f3ff; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #7c3aed;">
                <h3 style="margin: 0 0 15px 0; color: #7c3aed;">New Appointment Details</h3>
                <p style="margin: 8px 0;"><strong>📅 Date:</strong> ${appointmentDate}</p>
                <p style="margin: 8px 0;"><strong>🕐 Time:</strong> ${appointmentTime}</p>
                <p style="margin: 8px 0;"><strong>👨‍⚕️ Provider:</strong> ${providerName}</p>
                <p style="margin: 8px 0;"><strong>📍 Location:</strong> ${providerAddress}</p>
              </div>
              <div style="text-align: center; margin-top: 30px;">
                <a href="https://imisihealth.lovable.app/appointments" style="background: #0077B6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">View My Appointments</a>
              </div>
            </div>
          </div>
        `;
        providerSubject = "";
        providerHtml = "";
        break;
    }

    const emailPromises = [];

    // Send patient email
    if (patientEmail && patientSubject) {
      emailPromises.push(
        resend.emails.send({
          from: "imisi Health <contact@imisihealth.com>",
          to: [patientEmail],
          subject: patientSubject,
          html: patientHtml,
        })
      );
    }

    // Send provider email
    if (providerEmail && providerSubject) {
      emailPromises.push(
        resend.emails.send({
          from: "imisi Health <contact@imisihealth.com>",
          to: [providerEmail],
          subject: providerSubject,
          html: providerHtml,
        })
      );
    }

    const results = await Promise.allSettled(emailPromises);
    console.log("Email results:", results);

    return new Response(
      JSON.stringify({ success: true, message: "Notifications sent", emailsSent: results.length }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in send-appointment-notification:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
