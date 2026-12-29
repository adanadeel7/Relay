import nodemailer, { Transporter } from "nodemailer";

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const host = process.env.BREVO_SMTP_HOST?.trim();
  const portRaw = process.env.BREVO_SMTP_PORT?.trim();
  const user = process.env.BREVO_SMTP_USER?.trim();
  const pass = process.env.BREVO_SMTP_KEY?.trim();

  if (!host || !portRaw || !user || !pass) {
    return null;
  }

  if (!cachedTransporter) {
    const port = Number(portRaw);
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });
  }

  return cachedTransporter;
}

export async function sendEmail(to: string, subject: string, html: string) {
  const transporter = getTransporter();
  if (!transporter) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP environment variables are not configured");
    }
    console.warn("Email env vars are not configured; skipping email send in non-production mode.");
    return;
  }

  await transporter.sendMail({
    from: process.env.EMAIL_FROM?.trim(),
    to,
    subject,
    html,
  });
}