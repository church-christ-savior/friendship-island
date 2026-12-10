
"use client";

import {
  useState,
  useRef,
  type ChangeEvent,
  type FormEvent,
  type SyntheticEvent,
} from "react";

type FieldName =
  | "child"
  | "age"
  | "parent"
  | "phone"
  | "email"
  | "address";

type Errors = Partial<Record<FieldName, string>>;

type State = {
  status: "idle" | "sending" | "done" | "error";
  error: string;
};

const ORDER: FieldName[] = [
  "child",
  "age",
  "parent",
  "phone",
  "email",
  "address",
];

const PREFIX = "+38 0";

const PHONE_RE = /^\+38 0\d{2} \d{3} \d{2} \d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const REQUEST_TIMEOUT = 30000;

// Формат телефону: +38 0XX XXX XX XX
function formatPhone(raw: string): string {
  let d = raw.replace(/\D/g, "");

  if (d.startsWith("380")) {
    d = d.slice(3);
  } else if (d === "3" || d === "38") {
    d = "";
  } else if (d.startsWith("0")) {
    d = d.slice(1);
  }

  d = d.slice(0, 9);

  const groups = [
    d.slice(0, 2),
    d.slice(2, 5),
    d.slice(5, 7),
    d.slice(7, 9),
  ]
    .filter(Boolean)
    .join(" ");

  return PREFIX + groups;
}

// Перевірка полів форми
function validate(
  data: Record<string, string>,
  phone: string
): Errors {
  const e: Errors = {};

  const child = (data.child ?? "").trim();
  const age = Number(data.age);
  const parent = (data.parent ?? "").trim();
  const email = (data.email ?? "").trim();
  const address = (data.address ?? "").trim();

  if (!child) {
    e.child = "Вкажіть ім'я та прізвище дитини";
  } else if (child.split(/\s+/).length < 2) {
    e.child = "Напишіть і ім'я, і прізвище дитини";
  }

  if (!data.age) {
    e.age = "Вкажіть вік дитини";
  } else if (
    !Number.isInteger(age) ||
    age < 7 ||
    age > 14
  ) {
    e.age =
      "Зустріч для дітей віком від 7 до 14 років";
  }

  if (!parent) {
    e.parent =
      "Вкажіть ваше ім'я та прізвище і ким ви доводитеся дитині";
  }

  if (phone === PREFIX) {
    e.phone = "Вкажіть контактний номер телефону";
  } else if (!PHONE_RE.test(phone)) {
    e.phone =
      "Введіть номер повністю: +38 0XX XXX XX XX";
  }

  if (email && !EMAIL_RE.test(email)) {
    e.email =
      "Перевірте пошту, вона має виглядати так: name@gmail.com";
  }

  if (!address) {
    e.address = "Вкажіть адресу проживання";
  }

  return e;
}

// Повідомлення про помилку поля
function Err({ m }: { m?: string }) {
  return m ? (
    <span className="field-err" role="alert">
      {m}
    </span>
  ) : null;
}

export default function ApplyForm({
  id,
  date,
  place,
}: {
  id?: string;
  date: string;
  place: string;
}) {
  const [state, setState] = useState<State>({
    status: "idle",
    error: "",
  });

  const [phone, setPhone] = useState(PREFIX);
  const [errors, setErrors] = useState<Errors>({});

  // Захист від одночасного повторного відправлення
  const submittingRef = useRef(false);

  // Маска телефону
  function onPhone(e: ChangeEvent<HTMLInputElement>) {
    setPhone(formatPhone(e.target.value));
  }

  // Захист префікса телефону
  function keepCaretAfterPrefix(
    e: SyntheticEvent<HTMLInputElement>
  ) {
    const el = e.currentTarget;

    requestAnimationFrame(() => {
      if ((el.selectionStart ?? 0) < PREFIX.length) {
        el.setSelectionRange(
          el.value.length,
          el.value.length
        );
      }
    });
  }

  // Прибираємо помилку під час редагування поля
  function onInput(e: FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement)
      .name as FieldName;

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  }

  // Відправлення форми
  async function onSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    // Не дозволяємо відправляти форму одночасно двічі
    if (submittingRef.current) return;

    const form = e.currentTarget;

    const data = Object.fromEntries(
      new FormData(form)
    ) as Record<string, string>;

    // Валідація
    const found = validate(data, phone);

    setErrors(found);

    const first = ORDER.find((k) => found[k]);

    if (first) {
      (
        form.elements.namedItem(
          first
        ) as HTMLInputElement | null
      )?.focus();

      return;
    }

    submittingRef.current = true;

    setState({
      status: "sending",
      error: "",
    });

    // Обмеження часу очікування
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT);

    try {
      const response = await fetch("/api/apply", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        cache: "no-store",
        signal: controller.signal,

        body: JSON.stringify({
          child: (data.child ?? "").trim(),
          age: (data.age ?? "").trim(),
          parent: (data.parent ?? "").trim(),
          phone,
          email: (data.email ?? "").trim(),
          address: (data.address ?? "").trim(),
          website: data.website ?? "",
        }),
      });

      // Отримуємо відповідь сервера
      const text = await response.text();

      let result: {
        ok: boolean;
        error?: string;
        number?: number;
      };

      try {
        result = JSON.parse(text);
      } catch {
        throw new Error(
          "Не вдалося отримати підтвердження. Можливо, вашу заявку вже прийнято. Зв'яжіться з організаторами перед повторною реєстрацією."
        );
      }

      // Перевіряємо результат
      if (
        !response.ok ||
        result?.ok !== true
      ) {
        if (response.status >= 500) {
          throw new Error(
            "Не вдалося підтвердити реєстрацію. Можливо, заявку вже прийнято. Зв'яжіться з організаторами перед повторним відправленням."
          );
        }

        throw new Error(
          result?.error ??
            "Не вдалося надіслати заявку."
        );
      }

      // Успішна реєстрація
      form.reset();

      setPhone(PREFIX);
      setErrors({});

      setState({
        status: "done",
        error: "",
      });

    } catch (err) {
      let message =
        "Не вдалося підтвердити реєстрацію.";

      if (controller.signal.aborted) {
        message =
          "Сервер довго відповідає. Можливо, вашу заявку вже прийнято. Зв'яжіться з організаторами перед повторною реєстрацією.";
      } else if (err instanceof TypeError) {
        message =
          "З'єднання із сервером перервано. Можливо, вашу заявку вже прийнято. Зв'яжіться з організаторами перед повторною реєстрацією.";
      } else if (err instanceof Error) {
        message = err.message;
      }

      setState({
        status: "error",
        error: message,
      });

    } finally {
      // Завжди завершуємо завантаження
      clearTimeout(timeout);

      submittingRef.current = false;

      setState((prev) =>
        prev.status === "sending"
          ? {
              status: "error",
              error:
                "Не вдалося підтвердити реєстрацію.",
            }
          : prev
      );
    }
  }

  // Повідомлення про успішну реєстрацію
  if (state.status === "done") {
    return (
      <div className="done" role="status">
        <p className="done-title">
          Заявку надіслано!
        </p>

        <p>
          <strong>Нагадуємо:</strong> {date}, {place}.
        </p>

        <p>
          Будемо раді провести цей різдвяний час
          разом! До зустрічі! 🎄
        </p>
      </div>
    );
  }

  const isSending = state.status === "sending";

  return (
    <form
      onSubmit={onSubmit}
      onInput={onInput}
      className="form"
      id={id}
      noValidate
      aria-busy={isSending}
    >
      <label>
        Ім'я та прізвище дитини

        <input
          name="child"
          autoComplete="off"
          aria-invalid={!!errors.child}
          readOnly={isSending}
        />

        <Err m={errors.child} />
      </label>

      <label>
        Вік дитини

        <input
          name="age"
          type="number"
          inputMode="numeric"
          min="7"
          max="14"
          aria-invalid={!!errors.age}
          readOnly={isSending}
        />

        <Err m={errors.age} />
      </label>

      <label>
        Ваше ім'я та прізвище і ким ви доводитеся
        дитині (мама, тато, бабуся…)

        <input
          name="parent"
          autoComplete="name"
          aria-invalid={!!errors.parent}
          readOnly={isSending}
        />

        <Err m={errors.parent} />
      </label>

      <label>
        Контактний номер телефону

        <input
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          value={phone}
          onChange={onPhone}
          onFocus={keepCaretAfterPrefix}
          onClick={keepCaretAfterPrefix}
          aria-invalid={!!errors.phone}
          readOnly={isSending}
        />

        <Err m={errors.phone} />
      </label>

      <label>
        Електронна пошта (за наявності)

        <input
          name="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          readOnly={isSending}
        />

        <Err m={errors.email} />
      </label>

      <label>
        Адреса проживання

        <input
          name="address"
          autoComplete="street-address"
          aria-invalid={!!errors.address}
          readOnly={isSending}
        />

        <Err m={errors.address} />
      </label>

      {/* Захист від простих ботів */}
      <input
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hp"
        aria-hidden="true"
      />

      {/* Повідомлення про помилку */}
      {state.status === "error" && (
        <p className="err" role="alert">
          {state.error}
        </p>
      )}

      {/* Кнопка відправлення */}
      <button
        type="submit"
        className="btn"
        disabled={isSending}
        aria-busy={isSending}
      >
        {isSending
          ? "Надсилаємо…"
          : "Записатися"}
      </button>
    </form>
  );
}
