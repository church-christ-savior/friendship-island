
import nodemailer from "nodemailer";
import type { Registration } from "./google-sheets";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendRegistrationEmail(
  data: Registration,
  date: string
) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  const configuredRecipients = process.env.EMAIL_TO || user || "";
  const to = [...new Set([
    ...configuredRecipients.split(","),
    "vikki.vol.math@gmail.com",
  ].map(email => email.trim()).filter(Boolean))].join(", ");

  if (!user || !pass || !to) {
    throw new Error("Gmail configuration missing");
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,

    auth: {
      user,
      pass: pass.replace(/\s/g, ""),
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  const fields = [
    ["Дата реєстрації", date],
    ["Ім'я та прізвище дитини", data.child],
    ["Вік дитини", data.age],
    ["Батьки / опікуни", data.parent],
    ["Контактний телефон", data.phone],
    ["Електронна пошта", data.email || "Не вказано"],
    ["Адреса проживання", data.address],
    ["Згода на обробку персональних даних", data.consent],
  ];

  const rows = fields.map(([label, value]) => `
    <tr>
      <td style="
        padding:12px;
        border-bottom:1px solid #e5e7eb;
        font-weight:bold;
        color:#374151;
      ">
        ${escapeHtml(label)}
      </td>
      <td style="
        padding:12px;
        border-bottom:1px solid #e5e7eb;
        color:#111827;
      ">
        ${escapeHtml(value)}
      </td>
    </tr>
  `).join("");

  await transporter.sendMail({
    from: `"Острів Дружби" <${user}>`,
    to,

    subject: "🎄 Нова реєстрація — Острів Дружби",

    text: [
      "Нова реєстрація — Острів Дружби",
      "",
      ...fields.map(([label, value]) =>
        `${label}: ${value}`
      ),
    ].join("\n"),

    html: `
      <div style="
        font-family:Arial,sans-serif;
        background:#f3f4f6;
        padding:24px;
      ">
        <div style="
          max-width:600px;
          margin:auto;
          background:#ffffff;
          border-radius:16px;
          overflow:hidden;
        ">
          <div style="
            background:#203e7c;
            color:#ffffff;
            padding:28px;
            text-align:center;
          ">
            <h1 style="margin:0;font-size:24px;">
              🎄 Острів Дружби
            </h1>
            <p>Нова реєстрація на різдвяну зустріч</p>
          </div>

          <div style="padding:20px;">
            <h2 style="color:#203e7c;">
              Дані учасника
            </h2>

            <table style="
              width:100%;
              border-collapse:collapse;
              font-size:14px;
            ">
              ${rows}
            </table>

            <p style="
              margin-top:24px;
              color:#6b7280;
              font-size:12px;
            ">
              Це автоматичне повідомлення із сайту.
            </p>
          </div>
        </div>
      </div>
    `,
  });
}
