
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
  consent: string;
  source: string;
};

function getConfig() {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;

  const sheetName =
    process.env.GOOGLE_SHEET_NAME || "Різдвяна зустріч";

  if (!spreadsheetId || !clientEmail || !privateKey) {
    throw new Error(
      "Google Sheets configuration missing"
    );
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

  return {
    sheets,
    spreadsheetId,
    sheet,
    sheetName,
  };
}

function getDateTime() {
  return new Intl.DateTimeFormat("uk-UA", {
    timeZone: "Europe/Kyiv",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

const TABLE_HEADERS = [
  "Час та дата реєстрації",
  "Ім'я та прізвище дитини",
  "Вік дитини",
  "Ім'я та прізвище і ким ви доводитеся дитині",
  "Номер телефону",
  "Електронна пошта",
  "Адреса проживання",
  "Request ID",
  "Статус email",
  "Дата надсилання email",
  "Згода на обробку персональних даних",
  "Джерело заявки",
];

const tableLayoutBySheet =
  new Map<string, Promise<void>>();

async function ensureTableLayout(
  config: ReturnType<typeof getConfig>
) {
  const {
    sheets,
    spreadsheetId,
    sheet,
    sheetName,
  } = config;

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheet}!A1:L1`,
  });

  const headers = response.data.values?.[0] ?? [];

  const isEmpty = headers.every(
    (value) => !String(value ?? "").trim()
  );

  if (isEmpty) {
    // Не записуємо заголовки поверх наявних заявок.
    const existing = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheet}!A2:L`,
    });

    if (existing.data.values?.length) {
      throw new Error(
        "Sheet contains data without headers"
      );
    }

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheet}!A1:L1`,
      valueInputOption: "RAW",
      requestBody: {
        values: [TABLE_HEADERS],
      },
    });

  } else {
    const validHeaders = TABLE_HEADERS
      .slice(0, 7)
      .every(
        (header, index) =>
          String(headers[index] ?? "").trim() === header
      );

    if (!validHeaders) {
      throw new Error(
        "Google Sheets column layout mismatch"
      );
    }

    const validSystemHeaders = TABLE_HEADERS
      .slice(7)
      .every((header, index) => {
        const current = String(
          headers[index + 7] ?? ""
        ).trim();

        return current === "" || current === header;
      });

    if (!validSystemHeaders) {
      throw new Error(
        "Google Sheets system columns mismatch"
      );
    }

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheet}!H1:L1`,
      valueInputOption: "RAW",
      requestBody: {
        values: [TABLE_HEADERS.slice(7)],
      },
    });
  }

  const metadata = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties(sheetId,title)",
  });

  const sheetId = metadata.data.sheets?.find(
    ({ properties }) =>
      properties?.title === sheetName
  )?.properties?.sheetId;

  if (sheetId === undefined || sheetId === null) {
    throw new Error("Registration sheet not found");
  }

  // Приховуємо службові колонки H–K.
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          updateDimensionProperties: {
            range: {
              sheetId,
              dimension: "COLUMNS",
              startIndex: 7,
              endIndex: 11,
            },
            properties: {
              hiddenByUser: true,
            },
            fields: "hiddenByUser",
          },
        },
      ],
    },
  });
}

async function prepareTable(
  config: ReturnType<typeof getConfig>
) {
  const key =
    `${config.spreadsheetId}:${config.sheetName}`;

  let pending = tableLayoutBySheet.get(key);

  if (!pending) {
    pending = ensureTableLayout(config);
    tableLayoutBySheet.set(key, pending);
  }

  try {
    await pending;
  } catch (error) {
    tableLayoutBySheet.delete(key);
    throw error;
  }
}

export async function findRegistration(
  requestId: string
) {
  const config = getConfig();

  await prepareTable(config);

  const { sheets, spreadsheetId, sheet } = config;

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheet}!H2:H`,
  });

  const rows = response.data.values ?? [];

  const index = rows.findIndex(
    (row) => String(row[0]) === requestId
  );

  if (index === -1) {
    return null;
  }

  return {
    requestId,
    row: index + 2,
  };
}

export async function saveRegistration(
  data: Registration
) {
  const config = getConfig();

  await prepareTable(config);

  const { sheets, spreadsheetId, sheet } = config;

  const date = getDateTime();

  const response =
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${sheet}!A:L`,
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
          "PENDING",
          "",
          data.consent,
          data.source,
        ]],
      },
    });

  if (response.data.updates?.updatedRows !== 1) {
    throw new Error(
      "Registration write not confirmed"
    );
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

export async function markEmailSent(
  requestId: string
) {
  const registration =
    await findRegistration(requestId);

  if (!registration) {
    throw new Error("Registration not found");
  }

  const {
    sheets,
    spreadsheetId,
    sheet,
  } = getConfig();

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range:
      `${sheet}!I${registration.row}:J${registration.row}`,

    valueInputOption: "RAW",

    requestBody: {
      values: [[
        "SENT",
        getDateTime(),
      ]],
    },
  });
}
