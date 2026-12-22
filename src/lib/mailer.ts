import nodemailer from "nodemailer";
import { site } from "@/lib/site";

export interface InquiryEmailInput {
  variant: "contact" | "booking" | "catering" | "event";
  pageTitle: string;
  name: string;
  email: string;
  phone: string;
  date?: string | null;
  time?: string | null;
  guests?: string | null;
  message: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getVariantLabel(variant: InquiryEmailInput["variant"]): string {
  switch (variant) {
    case "booking":
      return "Table Reservation Request";
    case "catering":
      return "Catering Inquiry";
    case "event":
      return "Event Reservation Request";
    default:
      return "Contact Inquiry";
  }
}

export function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === "true"
      : port === 465;
  const from = process.env.SMTP_FROM?.trim() || (user ? `"${site.name}" <${user}>` : "");
  const to = process.env.CONTACT_TO_EMAIL?.trim() || site.email;
  const dryRun = process.env.SMTP_DRY_RUN === "true";

  return { host, port, secure, user, pass, from, to, dryRun };
}

export async function sendInquiryEmail(input: InquiryEmailInput): Promise<void> {
  const cfg = getSmtpConfig();

  if (cfg.dryRun) {
    console.log("[Mailer Dry Run]", JSON.stringify({ ...input, to: cfg.to }));
    return;
  }

  if (!cfg.host || !cfg.user || !cfg.pass) {
    throw new Error("SMTP_NOT_CONFIGURED");
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });

  const label = getVariantLabel(input.variant);
  const subject = `[${site.name}] ${label} — ${input.name}`;

  const detailRows: [string, string][] = [
    ["Inquiry Type", label],
    ["Page", input.pageTitle],
    ["Name", input.name],
    ["Email", input.email],
    ["Phone", input.phone],
  ];
  if (input.date) detailRows.push(["Preferred Date", input.date]);
  if (input.time) detailRows.push(["Preferred Time", input.time]);
  if (input.guests) detailRows.push(["Number of Guests", input.guests]);

  const textBody = [
    `${label} (${input.pageTitle})`,
    "----------------------------------------",
    ...detailRows.map(([k, v]) => `${k}: ${v}`),
    "",
    "Message:",
    input.message,
  ].join("\n");

  const tableRowsHtml = detailRows
    .map(
      ([k, v]) => `
        <tr>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;background:#fffaf2;font-weight:600;color:#141b38;width:160px;">${escapeHtml(k)}</td>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;color:#374151;">${escapeHtml(v)}</td>
        </tr>`
    )
    .join("");

  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#1f2937;">
      <div style="background:#0d0d0d;padding:20px 24px;border-bottom:3px solid #f99a08;">
        <h2 style="margin:0;color:#f99a08;font-size:20px;">${escapeHtml(site.name)}</h2>
        <p style="margin:4px 0 0;color:#e5e7eb;font-size:13px;">${escapeHtml(label)} — ${escapeHtml(input.pageTitle)}</p>
      </div>
      <div style="padding:24px;background:#ffffff;border:1px solid #e5e7eb;border-top:none;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${tableRowsHtml}
        </table>
        <div style="margin-top:20px;padding:14px 16px;background:#f9fafb;border-left:4px solid #f99a08;border-radius:4px;">
          <p style="margin:0 0 6px;font-weight:700;color:#141b38;font-size:13px;">Message:</p>
          <p style="margin:0;white-space:pre-line;font-size:14px;line-height:1.6;">${escapeHtml(input.message)}</p>
        </div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: cfg.from,
    to: cfg.to,
    replyTo: input.email,
    subject,
    text: textBody,
    html: htmlBody,
  });

  if (process.env.SEND_CUSTOMER_CONFIRMATION === "true") {
    await transporter.sendMail({
      from: cfg.from,
      to: input.email,
      replyTo: cfg.to,
      subject: `Thank you for contacting ${site.name}`,
      text: `Hi ${input.name},\n\nThank you for reaching out to ${site.name}. We have received your ${label.toLowerCase()} and our team will respond shortly.\n\nFor urgent bookings, please call us on ${site.phoneDisplay}.\n\nWarm regards,\n${site.name}\n${site.address}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1f2937;">
          <div style="background:#0d0d0d;padding:18px 24px;border-bottom:3px solid #f99a08;">
            <h2 style="margin:0;color:#f99a08;font-size:18px;">${escapeHtml(site.name)}</h2>
          </div>
          <div style="padding:24px;border:1px solid #e5e7eb;border-top:none;line-height:1.6;font-size:14px;">
            <p>Hi ${escapeHtml(input.name)},</p>
            <p>Thank you for your <strong>${escapeHtml(label.toLowerCase())}</strong>. Our team has received your details and will get back to you shortly.</p>
            <p>For immediate assistance or same-day table bookings, please call us on <a href="tel:${site.phone}" style="color:#d98200;font-weight:700;">${escapeHtml(site.phoneDisplay)}</a>.</p>
            <p style="margin-top:20px;">Warm regards,<br/><strong>${escapeHtml(site.name)}</strong><br/>${escapeHtml(site.address)}</p>
          </div>
        </div>
      `,
    });
  }
}
