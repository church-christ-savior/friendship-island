
import { google } from "googleapis";

import { createPrivateKey } from "node:crypto";

function normalizePrivateKey(value: string): string {
  const key = value
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .trim();

  try {
    createPrivateKey(key);
  } catch {
    throw new Error(
      "GOOGLE_PRIVATE_KEY has an invalid format"
    );
  }

  return key + "\n";
}

export type Registration = {
  requestId: string;
  child: string;
  age: string;
  parent: string;
  phone: string;
  email: string;
  address: string;
};

function getConfig() {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;
  const sheetName =
    process.env.GOOGLE_SHEET_NAME || "Різдвяна зустріч";

  if (!spreadsheetId || !clientEmail || !privateKey) {
    throw new Error("Google Sheets configuration missing");
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: normalizePrivateKey(privateKey),
    scopes: [
      "https://www.googleapis.com/auth/spreadsheets",
    ],
  });

  const sheets = google.sheets({
    version: "v4",
    auth,
  });

  const sheet = `'${sheetName.replace(/'/g, "''")}'`;

  return { sheets, spreadsheetId, sheet };
}

export async function findRegistration(requestId: string) {
  const { sheets, spreadsheetId, sheet } = getConfig();

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheet}!I2:I`,
  });

  const rows = response.data.values ?? [];

  const index = rows.findIndex(
    (row) => String(row[0]) === requestId
  );

  if (index === -1) return null;

  return {
    requestId,
    row: index + 2,
  };
}

export async function saveRegistration(data: Registration) {
  const { sheets, spreadsheetId, sheet } = getConfig();

  const date = new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date());

  const response = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheet}!A:K`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",

    requestBody: {
      values: [[
        "",
        date,
        data.child,
        Number(data.age),
        data.parent,
        data.phone,
        data.email,
        data.address,
        data.requestId,
        "PENDING",
        "",
      ]],
    },
  });

  if (response.data.updates?.updatedRows !== 1) {
    throw new Error("Registration write not confirmed");
  }

  const updatedRange =
    response.data.updates.updatedRange ?? "";

  const match = updatedRange.match(/![A-Z]+(\d+)/);

  return {
    requestId: data.requestId,
    row: match ? Number(match[1]) : null,
    date,
  };
}

export async function markEmailSent(requestId: string) {
  const registration = await findRegistration(requestId);

  if (!registration) {
    throw new Error("Registration not found");
  }

  const { sheets, spreadsheetId, sheet } = getConfig();

  const date = new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date());

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${sheet}!J${registration.row}:K${registration.row}`,
    valueInputOption: "RAW",

    requestBody: {
      values: [["SENT", date]],
    },
  });
}
