import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  return transporter;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean; error?: string }> {
  try {
    const t = getTransporter();
    await t.sendMail({
      from: process.env.EMAIL_FROM || 'no-reply@clinic.test',
      to: input.to,
      subject: input.subject,
      html: input.html
    });
    return { ok: true };
  } catch (err: any) {
    console.error('[email.sendEmail] failed:', err?.message || err);
    return { ok: false, error: err?.message || 'Unknown email error' };
  }
}

export const emailTemplates = {
  appointmentConfirmed: (patientName: string, doctorName: string, when: string) => ({
    subject: 'Your appointment is confirmed',
    html: `<p>Hi ${patientName},</p><p>Your appointment with Dr. ${doctorName} on <b>${when}</b> is confirmed.</p>`
  }),
  appointmentCancelledDueToLeave: (patientName: string, doctorName: string, when: string) => ({
    subject: 'Your appointment has been cancelled',
    html: `<p>Hi ${patientName},</p><p>Unfortunately Dr. ${doctorName} is on leave and your appointment on <b>${when}</b> has been cancelled. Please rebook at your convenience.</p>`
  }),
  medicationReminder: (patientName: string, medication: string, timing: string) => ({
    subject: `Medication reminder: ${medication}`,
    html: `<p>Hi ${patientName},</p><p>This is a reminder to take <b>${medication}</b> (${timing}).</p>`
  })
};
