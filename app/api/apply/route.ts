
type Application = {
  child?: string;
  age?: string | number;
  parent?: string;
  phone?: string;
  email?: string;
  address?: string;
  website?: string; // honeypot
};

type ScriptResponse = {
  ok: boolean;
  number?: number;
  emailSent?: boolean;
  error?: string;
};

export async function POST(req: Request) {
  try {
    const d = (await req.json()) as Application;

    // Захист від простих ботів
    if (d.website) {
      return Response.json({ ok: true });
    }

    // Підготовка даних
    const child = String(d.child ?? "").trim();
    const age = String(d.age ?? "").trim();
    const parent = String(d.parent ?? "").trim();
    const phone = String(d.phone ?? "").trim();
    const email = String(d.email ?? "").trim();
    const address = String(d.address ?? "").trim();

    // Перевірка обов'язкових полів
    if (!child || !age || !parent || !phone || !address) {
      return Response.json(
        {
          ok: false,
          error: "Заповніть обов'язкові поля",
        },
        { status: 400 }
      );
    }

    // Перевірка телефону
    if (!/^\+38 0\d{2} \d{3} \d{2} \d{2}$/.test(phone)) {
      return Response.json(
        {
          ok: false,
          error: "Некоректний номер телефону",
        },
        { status: 400 }
      );
    }

    // Перевірка електронної пошти
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return Response.json(
        {
          ok: false,
          error: "Некоректна електронна пошта",
        },
        { status: 400 }
      );
    }

    // Змінні середовища
    const url = process.env.GOOGLE_SCRIPT_URL;
    const secret = process.env.FORM_SECRET;

    if (!url || !secret) {
      console.error("Missing form environment variables");

      return Response.json(
        {
          ok: false,
          error: "Форма ще не підключена",
        },
        { status: 500 }
      );
    }

    // Надсилання даних у Google Apps Script
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      redirect: "follow",
      cache: "no-store",
      body: JSON.stringify({
        child,
        age,
        parent,
        phone,
        email,
        address,
        secret,
      }),
    });

    if (!res.ok) {
      throw new Error(`Google Script HTTP ${res.status}`);
    }

    // Отримання JSON-відповіді
    const result = (await res.json()) as ScriptResponse;

    if (result.ok !== true) {
      throw new Error("Google Script rejected application");
    }

    // Заявка збережена, навіть якщо лист не надійшов
    if (result.emailSent === false) {
      console.warn("Application saved, email delivery failed");
    }

    return Response.json({
      ok: true,
      number: result.number,
    });

  } catch {
    console.error("Application submission failed");

    return Response.json(
      {
        ok: false,
        error: "Не вдалося надіслати. Спробуйте ще раз.",
      },
      { status: 500 }
    );
  }
}
