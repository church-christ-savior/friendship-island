
"use client";

import {
  useState,
  useRef,
  type ChangeEvent,
  type FormEvent,
  type SyntheticEvent,
} from "react";
import {
  OTHER_RELATIONSHIP,
  RELATIONSHIP_OPTIONS,
} from "@/lib/relationships";

type FieldName =
  | "child"
  | "age"
  | "parent"
  | "relationship"
  | "customRelationship"
  | "phone"
  | "email"
  | "address"
  | "consent";

type Errors = Partial<Record<FieldName, string>>;

type State = {
  status:
    | "idle"
    | "sending"
    | "checking"
    | "done"
    | "error";
  error: string;
};

type Payload = {
  requestId: string;
  child: string;
  age: string;
  parent: string;
  relationship: string;
  customRelationship: string;
  phone: string;
  email: string;
  address: string;
  consent: string;
  website: string;
};

type ApiResponse = {
  ok: boolean;
  saved?: boolean;
  number?: number;
  requestId?: string;
  error?: string;
};

const ORDER: FieldName[] = [
  "child",
  "age",
  "parent",
  "relationship",
  "customRelationship",
  "phone",
  "email",
  "address",
  "consent",
];

const PREFIX = "+38 0";

const PHONE_RE =
  /^\+38 0\d{2} \d{3} \d{2} \d{2}$/;

const EMAIL_RE =
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function createRequestId(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return Array.from(
    crypto.getRandomValues(new Uint8Array(16))
  )
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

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

function validate(
  data: Record<string, string>,
  phone: string
): Errors {
  const e: Errors = {};

  const child = (data.child ?? "").trim();
  const age = Number(data.age);
  const parent = (data.parent ?? "").trim();
  const relationship = (data.relationship ?? "").trim();
  const email = (data.email ?? "").trim();

  if (!child) {
    e.child = "Вкажіть ім'я та прізвище дитини";
  } else if (child.split(/\s+/).length < 2) {
    e.child =
      "Напишіть і ім'я, і прізвище дитини";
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
  } else if (parent.split(/\s+/).length < 2) {
    e.parent = "Напишіть і ім'я, і прізвище";
  }

  if (!RELATIONSHIP_OPTIONS.includes(relationship as (typeof RELATIONSHIP_OPTIONS)[number])) {
    e.relationship = "Оберіть, ким ви доводитеся дитині";
  } else if (
    relationship === OTHER_RELATIONSHIP &&
    !(data.customRelationship ?? "").trim()
  ) {
    e.customRelationship = "Уточніть, ким ви доводитеся дитині";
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

  if (!(data.address ?? "").trim()) {
        e.address = "Вкажіть місто, вулицю та номер будинку";
  }

  if (data.consent !== "yes") {
    e.consent = "Надайте згоду на обробку персональних даних";
  }

  return e;
}

function Err({ m }: { m?: string }) {
  return m ? (
    <span className="field-err" role="alert">
      {m}
    </span>
  ) : null;
}

class ValidationError extends Error {}

async function apiRequest(
  data: Record<string, string>,
  timeoutMs = 25000
): Promise<ApiResponse | null> {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch("/api/apply", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      cache: "no-store",
      signal: controller.signal,
      body: JSON.stringify({ ...data, source: "web" }),
    });

    const result =
      (await response.json()) as ApiResponse;

    if (response.status === 400) {
      throw new ValidationError(
        result.error ?? "Перевірте дані форми"
      );
    }

    if (!response.ok || result.ok !== true) {
      return null;
    }

    return result;

  } catch (error) {
    if (error instanceof ValidationError) {
      throw error;
    }

    return null;

  } finally {
    clearTimeout(timeout);
  }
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
  const [relationship, setRelationship] = useState("");

  const submittingRef = useRef(false);

  // Зберігаємо ID і дані незавершеної заявки
  // для безпечної повторної спроби
  const pendingRef = useRef<Payload | null>(null);

  function onPhone(e: ChangeEvent<HTMLInputElement>) {
    setPhone(formatPhone(e.target.value));
  }

  function onRelationship(e: ChangeEvent<HTMLSelectElement>) {
    setRelationship(e.target.value);
    setErrors((prev) => ({
      ...prev,
      relationship: undefined,
      customRelationship: undefined,
    }));
  }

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

  function completeRegistration(form: HTMLFormElement) {
    pendingRef.current = null;

    form.reset();
    setPhone(PREFIX);
    setRelationship("");
    setErrors({});

    setState({
      status: "done",
      error: "",
    });
  }

  async function onSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (submittingRef.current) return;

    const form = e.currentTarget;

    const data = Object.fromEntries(
      new FormData(form)
    ) as Record<string, string>;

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

    try {
      const fields = {
        child: (data.child ?? "").trim(),
        age: (data.age ?? "").trim(),
        parent: (data.parent ?? "").trim(),
        relationship: (data.relationship ?? "").trim(),
        customRelationship: (data.customRelationship ?? "").trim(),
        phone,
        email: (data.email ?? "").trim(),
        address: (data.address ?? "").trim(),
        consent: data.consent ?? "",
        website: data.website ?? "",
      };

      const previous = pendingRef.current;

      // Якщо попередню заявку не підтверджено,
      // не створюємо новий ID
      const payload: Payload = previous ?? {
        requestId: createRequestId(),
        ...fields,
      };

      pendingRef.current = payload;

      // Перша спроба реєстрації
      let result = await apiRequest({
        action: "apply",
        ...payload,
      });

      if (
        result?.saved === true &&
        result.requestId === payload.requestId
      ) {
        completeRegistration(form);
        return;
      }

      // Якщо відповідь затрималася,
      // перевіряємо фактичний запис у таблиці
      setState({
        status: "checking",
        error: "",
      });

      for (let attempt = 0; attempt < 3; attempt++) {
        await delay(1500);

        result = await apiRequest(
          {
            action: "status",
            requestId: payload.requestId,
          },
          25000
        );

        if (
          result?.saved === true &&
          result.requestId === payload.requestId
        ) {
          completeRegistration(form);
          return;
        }

        // Безпечна повторна спроба з тим самим ID
        if (
          attempt === 0 ||
          result?.saved === false
        ) {
          result = await apiRequest({
            action: "apply",
            ...payload,
          });

          if (
            result?.saved === true &&
            result.requestId === payload.requestId
          ) {
            completeRegistration(form);
            return;
          }
        }
      }

      setState({
        status: "error",
        error:
          "Не вдалося підтвердити реєстрацію через з'єднання. Натисніть «Перевірити заявку», щоб продовжити без створення дубліката.",
      });

    } catch (error) {
      if (error instanceof ValidationError) {
        pendingRef.current = null;
      }

      setState({
        status: "error",
        error:
          error instanceof ValidationError
            ? error.message
            : "Не вдалося підтвердити реєстрацію. Спробуйте ще раз.",
      });

    } finally {
      submittingRef.current = false;

      setState((prev) =>
        prev.status === "sending" ||
        prev.status === "checking"
          ? {
              status: "error",
              error:
                "Не вдалося підтвердити реєстрацію.",
            }
          : prev
      );
    }
  }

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

  const isBusy =
    state.status === "sending" ||
    state.status === "checking";

  const isPending = pendingRef.current !== null;

  const lockFields = isBusy || isPending;

  return (
    <form
      onSubmit={onSubmit}
      onInput={onInput}
      className="form"
      id={id}
      noValidate
      aria-busy={isBusy}
    >
      <label>
        Ім'я та прізвище дитини

        <input
          name="child"
          autoComplete="off"
          aria-invalid={!!errors.child}
          readOnly={lockFields}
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
          readOnly={lockFields}
        />

        <Err m={errors.age} />
      </label>

      <label>
        Ваше ім'я та прізвище

        <input
          name="parent"
          autoComplete="name"
          aria-invalid={!!errors.parent}
          readOnly={lockFields}
        />

        <Err m={errors.parent} />
      </label>

      <label>
        Ким ви доводитеся дитині

        <select
          name="relationship"
          value={relationship}
          onChange={onRelationship}
          aria-invalid={!!errors.relationship}
          disabled={lockFields}
        >
          <option value="" disabled>Оберіть варіант</option>
          {RELATIONSHIP_OPTIONS.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>

        <Err m={errors.relationship} />
      </label>

      {relationship === OTHER_RELATIONSHIP && (
        <label>
          Уточніть, ким ви доводитеся дитині

          <input
            name="customRelationship"
            aria-invalid={!!errors.customRelationship}
            readOnly={lockFields}
          />

          <Err m={errors.customRelationship} />
        </label>
      )}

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
          readOnly={lockFields}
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
          readOnly={lockFields}
        />

        <Err m={errors.email} />
      </label>

      <label>
        Адреса проживання (місто, вулиця та номер будинку)

        <input
          name="address"
          autoComplete="street-address"
          placeholder="Дрогобич, вул. Богдана Лепкого 29"
          aria-invalid={!!errors.address}
          readOnly={lockFields}
        />

        <Err m={errors.address} />
      </label>

      <input
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hp"
        aria-hidden="true"
      />

      <label className="consent-field">
        <input
          type="checkbox"
          name="consent"
          value="yes"
          required
          aria-invalid={!!errors.consent}
        />
        <span>
          Я, як представник дитини, надаю згоду на обробку моїх персональних даних та персональних даних дитини для реєстрації й організації її участі в різдвяній зустрічі.
        </span>
      </label>
      <Err m={errors.consent} />

      {state.status === "error" && (
        <p className="err" role="alert">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        className="btn"
        disabled={isBusy}
        aria-busy={isBusy}
      >
        {state.status === "sending"
          ? "Надсилаємо…"
          : state.status === "checking"
          ? "Підтверджуємо реєстрацію…"
          : isPending
          ? "Перевірити заявку"
          : "Записатися"}
      </button>
    </form>
  );
}
