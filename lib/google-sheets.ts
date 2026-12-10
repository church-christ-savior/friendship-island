
import { google } from "googleapis";
import { createPrivateKey, randomUUID } from "node:crypto";
import { redis } from "./redis";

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
  "Згода на обробку персональних даних",
  "Джерело заявки",
];

function registrationKey(requestId: string) {
  return `registration:request:${requestId}`;
}

const CELL_BORDER = {
  style: "SOLID" as const,
  color: { red: 0.78, green: 0.82, blue: 0.88 },
};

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

    const requestIdColumn = String(headers[7] ?? "").trim();
    const alreadyClean = [headers[7], headers[8]]
      .every((value, index) => {
        const current = String(value ?? "").trim();
        return current === "" || current === TABLE_HEADERS[index + 7];
      });

    if (requestIdColumn && requestIdColumn !== "Request ID" && !alreadyClean) {
      throw new Error(
        "Google Sheets column layout mismatch"
      );
    }

    if (requestIdColumn === "Request ID") {
      // Keep legacy request IDs in Redis before removing their spreadsheet column.
      const oldIds = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${sheet}!H2:H`,
      });
      const requestIds = [...new Set(
        (oldIds.data.values ?? [])
          .map(row => String(row[0] ?? "").trim())
          .filter(Boolean)
      )];
      for (let index = 0; index < requestIds.length; index += 100) {
        await Promise.all(
          requestIds.slice(index, index + 100).map(id =>
            redis.set(registrationKey(id), true)
          )
        );
      }

      const metadata = await sheets.spreadsheets.get({
        spreadsheetId,
        fields: "sheets.properties(sheetId,title)",
      });
      const sheetId = metadata.data.sheets?.find(
        ({ properties }) => properties?.title === sheetName
      )?.properties?.sheetId;
      if (sheetId === undefined || sheetId === null) {
        throw new Error("Registration sheet not found");
      }

      // Remove legacy Request ID/email tracking columns; consent and source shift into H–I.
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [{
            deleteDimension: {
              range: {
                sheetId,
                dimension: "COLUMNS",
                startIndex: 7,
                endIndex: 10,
              },
            },
          }],
        },
      });

    }
  }

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${sheet}!A1:I1`,
    valueInputOption: "RAW",
    requestBody: {
      values: [TABLE_HEADERS],
    },
  });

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

  // Keep consent and source visible as ordinary registration fields.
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
              endIndex: 9,
            },
            properties: {
              hiddenByUser: false,
            },
            fields: "hiddenByUser",
          },
        },
      ],
    },
  });

  const bordersMarker = `google-sheets:row-borders:${spreadsheetId}:${sheetName}`;
  if (!(await redis.get<boolean>(bordersMarker))) {
    try {
      const existingRows = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${sheet}!A2:I`,
      });
      const rowCount = existingRows.data.values?.length ?? 0;
      if (rowCount > 0) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: {
            requests: [{
              updateBorders: {
                range: {
                  sheetId,
                  startRowIndex: 1,
                  endRowIndex: rowCount + 1,
                  startColumnIndex: 0,
                  endColumnIndex: TABLE_HEADERS.length,
                },
                top: CELL_BORDER,
                bottom: CELL_BORDER,
                left: CELL_BORDER,
                right: CELL_BORDER,
                innerVertical: CELL_BORDER,
                innerHorizontal: CELL_BORDER,
              },
            }],
          },
        });
      }
      await redis.set(bordersMarker, true);
    } catch (error) {
      console.error("Could not add borders to existing registration rows", {
        errorName: error instanceof Error ? error.name : "UnknownError",
      });
    }
  }
}

async function prepareTable(
  config: ReturnType<typeof getConfig>
) {
  const key =
    `${config.spreadsheetId}:${config.sheetName}`;

  let pending = tableLayoutBySheet.get(key);

  if (!pending) {
    pending = (async () => {
      const lockKey = `google-sheets:layout-lock:${key}`;
      const deadline = Date.now() + 30_000;

      while (Date.now() < deadline) {
        const lockToken = randomUUID();
        const acquired = await redis.set(lockKey, lockToken, { nx: true, ex: 60 });
        if (acquired === "OK") {
          try {
            await ensureTableLayout(config);
          } finally {
            if (await redis.get<string>(lockKey) === lockToken) {
              await redis.del(lockKey);
            }
          }
          return;
        }

        await new Promise(resolve => setTimeout(resolve, 250));
      }

      throw new Error("Timed out waiting for registration sheet layout lock");
    })();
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
  const exists = await redis.get<boolean>(registrationKey(requestId));
  return exists ? { requestId } : null;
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
      range: `${sheet}!A:I`,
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

  await redis.set(registrationKey(data.requestId), true);

  const updatedRange =
    response.data.updates.updatedRange ?? "";

  const match = updatedRange.match(/![A-Z]+(\d+)/);
  const row = match ? Number(match[1]) : null;

  if (row) {
    try {
      const metadata = await sheets.spreadsheets.get({
        spreadsheetId,
        fields: "sheets.properties(sheetId,title)",
      });
      const sheetId = metadata.data.sheets?.find(
        ({ properties }) => properties?.title === config.sheetName
      )?.properties?.sheetId;

      if (sheetId !== undefined && sheetId !== null) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: {
            requests: [{
              updateBorders: {
                range: {
                  sheetId,
                  startRowIndex: row - 1,
                  endRowIndex: row,
                  startColumnIndex: 0,
                  endColumnIndex: TABLE_HEADERS.length,
                },
                top: CELL_BORDER,
                bottom: CELL_BORDER,
                left: CELL_BORDER,
                right: CELL_BORDER,
                innerVertical: CELL_BORDER,
              },
            }],
          },
        });
      }
    } catch (error) {
      console.error("Could not add borders to registration row", {
        errorName: error instanceof Error ? error.name : "UnknownError",
      });
    }
  }

  return {
    requestId: data.requestId,
    row,
    date,
  };
}
