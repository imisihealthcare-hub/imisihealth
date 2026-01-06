import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Appointment {
  id: string;
  appointment_date: string;
  appointment_time: string;
  service_type: string | null;
  patient_id: string;
  provider_id: string;
}

interface Patient {
  id: string;
  full_name: string;
  phone_number: string;
  user_id: string;
}

interface Provider {
  id: string;
  full_name: string;
  provider_type: string;
  address: string;
  phone_number: string;
  user_id: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const resendApiKey = Deno.env.get("RESEND_API_KEY");

  if (!resendApiKey) {
    console.error("RESEND_API_KEY not configured");
    return new Response(
      JSON.stringify({ error: "Email service not configured" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  const resend = new Resend(resendApiKey);

  try {
    const now = new Date();
    console.log(`Running reminder check at ${now.toISOString()}`);

    // Get appointments within 24 hours that haven't been reminded
    const { data: upcomingAppointments, error: appointmentsError } = await supabase
      .from("appointments")
      .select("id, appointment_date, appointment_time, service_type, patient_id, provider_id")
      .in("status", ["pending", "confirmed"])
      .gte("appointment_date", now.toISOString().split("T")[0]);

    if (appointmentsError) {
      console.error("Error fetching appointments:", appointmentsError);
      throw appointmentsError;
    }

    console.log(`Found ${upcomingAppointments?.length || 0} upcoming appointments`);

    let remindersSent = 0;

    for (const appointment of upcomingAppointments || []) {
      const appointmentDateTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
      const hoursUntil = (appointmentDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

      console.log(`Appointment ${appointment.id}: ${hoursUntil.toFixed(1)} hours until appointment`);

      // Determine which reminders to send
      const remindersToSend: { type: string; recipient: "patient" | "provider" }[] = [];

      if (hoursUntil > 0 && hoursUntil <= 24 && hoursUntil > 12) {
        remindersToSend.push({ type: "24h_patient", recipient: "patient" });
        remindersToSend.push({ type: "24h_provider", recipient: "provider" });
      } else if (hoursUntil > 0 && hoursUntil <= 12) {
        remindersToSend.push({ type: "12h_patient", recipient: "patient" });
        remindersToSend.push({ type: "12h_provider", recipient: "provider" });
      }

      for (const reminder of remindersToSend) {
        // Check if reminder already sent
        const { data: existingReminder } = await supabase
          .from("appointment_reminders")
          .select("id")
          .eq("appointment_id", appointment.id)
          .eq("reminder_type", reminder.type)
          .maybeSingle();

        if (existingReminder) {
          console.log(`Reminder ${reminder.type} already sent for appointment ${appointment.id}`);
          continue;
        }

        try {
          // Fetch recipient details
          let recipientEmail: string | null = null;
          let recipientName: string = "";
          let otherPartyName: string = "";
          let otherPartyType: string = "";
          let location: string = "";

          if (reminder.recipient === "patient") {
            const { data: patient } = await supabase
              .from("patients")
              .select("id, full_name, user_id")
              .eq("id", appointment.patient_id)
              .single();

            const { data: provider } = await supabase
              .from("providers")
              .select("full_name, provider_type, address")
              .eq("id", appointment.provider_id)
              .single();

            if (patient && provider) {
              const { data: userData } = await supabase.auth.admin.getUserById(patient.user_id);
              recipientEmail = userData.user?.email || null;
              recipientName = patient.full_name;
              otherPartyName = provider.full_name;
              otherPartyType = provider.provider_type;
              location = provider.address;
            }
          } else {
            const { data: provider } = await supabase
              .from("providers")
              .select("id, full_name, user_id, address")
              .eq("id", appointment.provider_id)
              .single();

            const { data: patient } = await supabase
              .from("patients")
              .select("full_name")
              .eq("id", appointment.patient_id)
              .single();

            if (provider && patient) {
              const { data: userData } = await supabase.auth.admin.getUserById(provider.user_id);
              recipientEmail = userData.user?.email || null;
              recipientName = provider.full_name;
              otherPartyName = patient.full_name;
              otherPartyType = "patient";
              location = provider.address;
            }
          }

          if (!recipientEmail) {
            console.error(`No email found for ${reminder.recipient} ${reminder.type}`);
            continue;
          }

          // Format date and time
          const dateStr = appointmentDateTime.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          });
          const timeStr = appointment.appointment_time;
          const hoursText = reminder.type.startsWith("24h") ? "24 hours" : "12 hours";
          const serviceType = appointment.service_type || "Consultation";

          // Generate email HTML
          const isPatient = reminder.recipient === "patient";
          const subjectLine = `⏰ Reminder: Appointment in ${hoursText} - ${dateStr}`;
          
          const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
                <h1 style="color: #ffffff; margin: 0; font-size: 24px;">⏰ Appointment Reminder</h1>
                <p style="color: #fef3c7; margin: 10px 0 0 0;">imisi Health</p>
              </div>
              
              <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
                <p>Hello <strong>${recipientName}</strong>,</p>
                
                <p>This is a friendly reminder that you have an appointment coming up in <strong>${hoursText}</strong>.</p>
                
                <div style="background: #fef3c7; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid #f59e0b;">
                  <h3 style="margin: 0 0 15px 0; color: #92400e;">📋 Appointment Details</h3>
                  <p style="margin: 8px 0;"><strong>📅 Date:</strong> ${dateStr}</p>
                  <p style="margin: 8px 0;"><strong>🕐 Time:</strong> ${timeStr}</p>
                  <p style="margin: 8px 0;"><strong>${isPatient ? "👨‍⚕️ Provider" : "👤 Patient"}:</strong> ${otherPartyName}${isPatient ? ` (${otherPartyType})` : ""}</p>
                  <p style="margin: 8px 0;"><strong>🏥 Service:</strong> ${serviceType}</p>
                  ${location ? `<p style="margin: 8px 0;"><strong>📍 Location:</strong> ${location}</p>` : ""}
                </div>
                
                ${isPatient ? `
                <p style="color: #666;">Please arrive 10-15 minutes before your scheduled time and bring any relevant medical records or documentation.</p>
                ` : `
                <p style="color: #666;">Please ensure you're prepared to receive this patient at the scheduled time.</p>
                `}
                
                <div style="text-align: center; margin-top: 30px;">
                  <a href="https://imisihealth.com/appointments" style="background: #0077B6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">View Appointment</a>
                </div>
                
                <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
                <p style="color: #888; font-size: 12px; text-align: center;">
                  This reminder was sent by imisi Health. If you need to reschedule, please do so as soon as possible.
                </p>
              </div>
            </body>
            </html>
          `;

          // Send email
          const { error: emailError } = await resend.emails.send({
            from: "imisi Health <contact@imisihealth.com>",
            to: [recipientEmail],
            subject: subjectLine,
            html: emailHtml,
          });

          if (emailError) {
            console.error(`Failed to send ${reminder.type} reminder:`, emailError);
            continue;
          }

          // Record that reminder was sent
          await supabase.from("appointment_reminders").insert({
            appointment_id: appointment.id,
            reminder_type: reminder.type,
          });

          remindersSent++;
          console.log(`Sent ${reminder.type} reminder for appointment ${appointment.id} to ${recipientEmail}`);
        } catch (err) {
          console.error(`Error sending reminder ${reminder.type}:`, err);
        }
      }
    }

    console.log(`Reminder job complete. Sent ${remindersSent} reminders.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Sent ${remindersSent} reminders`,
        timestamp: now.toISOString()
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in send-appointment-reminders:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
