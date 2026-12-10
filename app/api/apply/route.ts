
import { after } from "next/server";

import {
  findRegistration,
  saveRegistration,
  type Registration,
} from "../../../lib/google-sheets";

import {
  sendRegistrationEmail,
} from "../../../lib/mail";
import {
  OTHER_RELATIONSHIP,
  RELATIONSHIP_OPTIONS,
} from "../../../lib/relationships";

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

    const source = d.source === "telegram" ? "telegram" : "web";
    if (d.consent !== "yes") {
      return invalid("Потрібна згода на обробку персональних даних");
    }

    const parentName = String(d.parent ?? "").trim();
    const relationshipOption = String(d.relationship ?? "").trim();
    const customRelationship = String(d.customRelationship ?? "").trim();
    const relationship = relationshipOption === OTHER_RELATIONSHIP
      ? customRelationship
      : relationshipOption;

    const data: Registration = {
      requestId,
      child: String(d.child ?? "").trim(),
      age: String(d.age ?? "").trim(),
      parent: `${parentName} — ${relationship}`,
      phone: String(d.phone ?? "").trim(),
      email: String(d.email ?? "").trim(),
      address: String(d.address ?? "").trim(),
      consent: source === "telegram" ? "Надано через Telegram" : "Надано через вебформу",
      source: source === "telegram" ? "Telegram-бот" : "Сайт",
    };

    if (
      !data.child ||
      !data.age ||
      !parentName ||
      !relationship ||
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

    if (parentName.split(/\s+/).length < 2) {
      return invalid(
        "Вкажіть ім'я та прізвище дорослого"
      );
    }

    if (
      !RELATIONSHIP_OPTIONS.includes(
        relationshipOption as (typeof RELATIONSHIP_OPTIONS)[number]
      ) ||
      (relationshipOption === OTHER_RELATIONSHIP && !customRelationship)
    ) {
      return invalid("Оберіть, ким ви доводитеся дитині");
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

      } catch {
        // Заявка залишається збереженою.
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
