
export const runtime = "nodejs";
export const maxDuration = 60;

type Application = {
  action?: string;
  requestId?: string;
  child?: string;
  age?: string | number;
  parent?: string;
  phone?: string;
  email?: string;
  address?: string;
  website?: string;
};

type ScriptResponse = {
  ok: boolean;
  saved?: boolean;
  number?: number;
  requestId?: string;
  error?: string;
};

export async function POST(req: Request) {
  try {
    const d = (await req.json()) as Application;

    const requestId = String(
      d.requestId ?? ""
    ).trim();

    if (
      !/^[a-zA-Z0-9-]{16,100}$/.test(requestId)
    ) {
      return Response.json(
        {
          ok: false,
          error: "Некоректний ідентифікатор заявки",
        },
        { status: 400 }
      );
    }

    const action =
      d.action === "status" ? "status" : "apply";

    const child = String(d.child ?? "").trim();
    const age = String(d.age ?? "").trim();
    const parent = String(d.parent ?? "").trim();
    const phone = String(d.phone ?? "").trim();
    const email = String(d.email ?? "").trim();
    const address = String(d.address ?? "").trim();

    if (action === "apply") {
      // Honeypot
      if (d.website) {
        return Response.json(
          {
            ok: false,
            error: "Не вдалося перевірити форму",
          },
          { status: 400 }
        );
      }

      if (
        !child ||
        !age ||
        !parent ||
        !phone ||
        !address
      ) {
        return Response.json(
          {
            ok: false,
            error: "Заповніть обов'язкові поля",
          },
          { status: 400 }
        );
      }

      if (child.split(/\s+/).length < 2) {
        return Response.json(
          {
            ok: false,
            error: "Вкажіть ім'я та прізвище дитини",
          },
          { status: 400 }
        );
      }

      const ageNumber = Number(age);

      if (
        !Number.isInteger(ageNumber) ||
        ageNumber < 7 ||
        ageNumber > 14
      ) {
        return Response.json(
          {
            ok: false,
            error: "Зустріч для дітей від 7 до 14 років",
          },
          { status: 400 }
        );
      }

      if (
        !/^\+38 0\d{2} \d{3} \d{2} \d{2}$/
          .test(phone)
      ) {
        return Response.json(
          {
            ok: false,
            error: "Некоректний номер телефону",
          },
          { status: 400 }
        );
      }

      if (
        email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
          .test(email)
      ) {
        return Response.json(
          {
            ok: false,
            error: "Некоректна електронна пошта",
          },
          { status: 400 }
        );
      }
    }

    const url = process.env.GOOGLE_SCRIPT_URL;
    const secret = process.env.FORM_SECRET;

    if (!url || !secret) {
      return Response.json(
        {
          ok: false,
          error: "Форма ще не підключена",
        },
        { status: 503 }
      );
    }

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      20000
    );

    try {
      const response = await fetch(url, {
        method: "POST",

        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },

        redirect: "follow",
        cache: "no-store",
        signal: controller.signal,

        body: JSON.stringify({
          action,
          requestId,
          child,
          age,
          parent,
          phone,
          email,
          address,
          secret,
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Google HTTP ${response.status}`
        );
      }

      const text = await response.text();

      const result = JSON.parse(
        text
      ) as ScriptResponse;

      if (result.ok !== true) {
        throw new Error(
          result.error === "Unauthorized"
            ? "Google authorization failed"
            : "Google processing failed"
        );
      }

      if (
        result.saved === true &&
        result.requestId === requestId
      ) {
        return Response.json({
          ok: true,
          saved: true,
          number: result.number,
          requestId,
        });
      }

      if (
        action === "status" &&
        result.saved === false
      ) {
        return Response.json({
          ok: true,
          saved: false,
        });
      }

      throw new Error(
        "Invalid registration confirmation"
      );

    } finally {
      clearTimeout(timeout);
    }

  } catch (error) {
    console.error(
      "Registration API:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return Response.json(
      {
        ok: false,
        retryable: true,
        error: "Не вдалося отримати підтвердження",
      },
      { status: 503 }
    );
  }
}
