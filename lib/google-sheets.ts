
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

  return { sheets, spreadsheetId, sheet, sheetName };
}

const tableLayoutBySheet = new Map<string, Promise<void>>();

const TABLE_HEADERS = [
  "Час та дата реєстрації",
  "Ім'я та прізвище дитини",
  "Вік дитини",
  "Ім'я та прізвище і ким ви доводитеся дитині",
  "Номер телефону",
  "Електронна пошта",
  "Адреса проживання",
];

async function hideSystemColumns(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string,
  sheetName: string
) {
  const response = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties(sheetId,title)",
  });

  const sheetId = response.data.sheets?.find(
    ({ properties }) => properties?.title === sheetName
  )?.properties?.sheetId;

  if (sheetId === undefined) {
    throw new Error("Registration sheet not found");
  }

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [{
        updateDimensionProperties: {
          range: {
            sheetId,
            dimension: "COLUMNS",
            startIndex: 7,
            endIndex: 11,
          },
          properties: { hiddenByUser: true },
          fields: "hiddenByUser",
        },
      }],
    },
  });
}

async function ensureTableLayout(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string,
  sheet: string,
  sheetName: string
) {
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheet}!A1:K`,
  });

  const rows = response.data.values ?? [];
  const hasCurrentHeaders = TABLE_HEADERS.every(
    (header, index) => rows[0]?.[index] === header
  );

  if (!hasCurrentHeaders) {
    const shiftedRows = [
      [...TABLE_HEADERS, ""],
      ...rows.slice(1).map((row) => {
        const candidateId = String(row[8] ?? row[0] ?? "");
        const requestId = /^[a-zA-Z0-9-]{16,100}$/.test(candidateId)
          ? candidateId
          : "";

        return [
          row[1] ?? "",
          row[2] ?? "",
          row[3] ?? "",
          row[4] ?? "",
          row[5] ?? "",
          row[6] ?? "",
          row[7] ?? "",
          requestId,
        ];
      }),
    ];

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheet}!A1:H${shiftedRows.length}`,
      valueInputOption: "RAW",
      requestBody: { values: shiftedRows },
    });
  }

  const lastRow = Math.max(rows.length, 1);

  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `${sheet}!I1:K${lastRow}`,
  });

  await hideSystemColumns(sheets, spreadsheetId, sheetName);
}

export async function findRegistration(requestId: string) {
  const { sheets, spreadsheetId, sheet, sheetName } = getConfig();

  const key = `${spreadsheetId}:${sheetName}`;
  let pending = tableLayoutBySheet.get(key);

  if (!pending) {
    pending = ensureTableLayout(
      sheets,
      spreadsheetId,
      sheet,
      sheetName
    );
    tableLayoutBySheet.set(key, pending);
  }

  try {
    await pending;
  } catch (error) {
    tableLayoutBySheet.delete(key);
    throw error;
  }

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheet}!H2:H`,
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
    range: `${sheet}!A:H`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",

    requestBody: {
      values: [[
        date,
        data.child,
        Number(data.age),
        data.parent,
        data.phone,
        data.email,
        data.address,
        data.requestId,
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
