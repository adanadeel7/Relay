import nodemailer, { Transporter } from "nodemailer";

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (
    !process.env.BREVO_SMTP_HOST ||
    !process.env.BREVO_SMTP_PORT ||
    !process.env.BREVO_SMTP_USER ||
    !process.env.BREVO_SMTP_KEY
  ) {
    return null;
  }

  if (!cachedTransporter) {
    const port = Number(process.env.BREVO_SMTP_PORT);
    cachedTransporter = nodemailer.createTransport({
      host: process.env.BREVO_SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.BREVO_SMTP_USER,
        pass: process.env.BREVO_SMTP_KEY,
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
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
}