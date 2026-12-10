
import { after } from "next/server";

import {
  findRegistration,
  saveRegistration,
  markEmailSent,
  type Registration,
} from "../../../lib/google-sheets";

import {
  sendRegistrationEmail,
} from "../../../lib/mail";

export const runtime = "nodejs";
export const maxDuration = 60;

function invalid(error: string) {
  return Response.json(
    { ok: false, error },
    { status: 400 }
  );
}

export async function POST(req: Request) {
  try {
    const d = await req.json();

    const requestId = String(
      d.requestId ?? ""
    ).trim();

    if (
      !/^[a-zA-Z0-9-]{16,100}$/.test(requestId)
    ) {
      return invalid("Некоректний ID заявки");
    }

    const action =
      d.action === "status" ? "status" : "apply";

    // Перевіряємо, чи заявку вже збережено
    const existing = await findRegistration(requestId);

    if (existing) {
      return Response.json({
        ok: true,
        saved: true,
        requestId,
      });
    }

    // Перевірка статусу без створення заявки
    if (action === "status") {
      return Response.json({
        ok: true,
        saved: false,
      });
    }

    // Захист від ботів
    if (d.website) {
      return invalid("Не вдалося перевірити форму");
    }

    const data: Registration = {
      requestId,
      child: String(d.child ?? "").trim(),
      age: String(d.age ?? "").trim(),
      parent: String(d.parent ?? "").trim(),
      phone: String(d.phone ?? "").trim(),
      email: String(d.email ?? "").trim(),
      address: String(d.address ?? "").trim(),
    };

    if (
      !data.child ||
      !data.age ||
      !data.parent ||
      !data.phone ||
      !data.address
    ) {
      return invalid("Заповніть обов'язкові поля");
    }

    if (data.child.split(/\s+/).length < 2) {
      return invalid(
        "Вкажіть ім'я та прізвище дитини"
      );
    }

    const age = Number(data.age);

    if (
      !Number.isInteger(age) ||
      age < 7 ||
      age > 14
    ) {
      return invalid(
        "Зустріч для дітей віком від 7 до 14 років"
      );
    }

    if (
      !/^\+38 0\d{2} \d{3} \d{2} \d{2}$/
        .test(data.phone)
    ) {
      return invalid("Некоректний номер телефону");
    }

    if (
      data.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
        .test(data.email)
    ) {
      return invalid("Некоректна електронна пошта");
    }

    // Зберігаємо заявку без Apps Script
    const registration = await saveRegistration(data);

    // Надсилаємо лист після відповіді користувачеві
    after(async () => {
      try {
        await sendRegistrationEmail(
          data,
          registration.date
        );

        await markEmailSent(requestId);

      } catch {
        // Заявка залишається збереженою.
        // Статус PENDING означає, що лист
        // потребує повторного надсилання.
        console.error(
          "Registration email delivery failed"
        );
      }
    });

    // Одразу підтверджуємо успішну реєстрацію
    return Response.json({
      ok: true,
      saved: true,
      requestId,
    });

  } catch (error) {
    const err = error as {
      message?: string;
      code?: string | number;
      response?: { status?: number };
    };
  
    console.error("REGISTRATION ERROR:", {
      message: err.message ?? "Unknown error",
      code: err.code,
      status: err.response?.status,
    });
  
    return Response.json(
      {
        ok: false,
        retryable: true,
        error: "Не вдалося підтвердити реєстрацію",
      },
      { status: 503 }
    );
  }
}
