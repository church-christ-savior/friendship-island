"use client";
import { useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";

type FieldName = "child" | "age" | "parent" | "phone" | "email" | "address";
type Errors = Partial<Record<FieldName, string>>;
type State = { status: "idle" | "sending" | "done" | "error"; error: string };

const ORDER: FieldName[] = ["child", "age", "parent", "phone", "email", "address"];
const PREFIX = "+38 0";
const PHONE_RE = /^\+38 0\d{2} \d{3} \d{2} \d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// "+38 0" завжди на місці, далі максимум 9 цифр: +38 0XX XXX XX XX
function formatPhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("380")) d = d.slice(3);
  else if (d === "3" || d === "38") d = "";
  else if (d.startsWith("0")) d = d.slice(1);
  d = d.slice(0, 9);
  const groups = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(" ");
  return PREFIX + groups;
}

function validate(data: Record<string, string>, phone: string): Errors {
  const e: Errors = {};
  const child = (data.child ?? "").trim();
  const age = Number(data.age);
  const parent = (data.parent ?? "").trim();
  const email = (data.email ?? "").trim();

  if (!child) e.child = "Вкажіть ім'я та прізвище дитини";
  else if (child.split(/\s+/).length < 2) e.child = "Напишіть і ім'я, і прізвище дитини";

  if (!data.age) e.age = "Вкажіть вік дитини";
  else if (!Number.isInteger(age) || age < 7 || age > 14) e.age = "Зустріч для дітей віком від 7 до 14 років";

  if (!parent) e.parent = "Вкажіть ваше ім'я та прізвище і ким ви доводитеся дитині";

  if (phone === PREFIX) e.phone = "Вкажіть контактний номер телефону";
  else if (!PHONE_RE.test(phone)) e.phone = "Введіть номер повністю: +38 0XX XXX XX XX";

  if (email && !EMAIL_RE.test(email)) e.email = "Перевірте пошту, вона має виглядати так: name@gmail.com";

  if (!(data.address ?? "").trim()) e.address = "Вкажіть адресу проживання";
  return e;
}

function Err({ m }: { m?: string }) {
  return m ? <span className="field-err" role="alert">{m}</span> : null;
}

export default function ApplyForm({ id, date, place }: { id?: string; date: string; place: string }) {
  const [state, setState] = useState<State>({ status: "idle", error: "" });
  const [phone, setPhone] = useState(PREFIX);
  const [errors, setErrors] = useState<Errors>({});

  function onPhone(e: ChangeEvent<HTMLInputElement>) {
    setPhone(formatPhone(e.target.value));
  }

  function keepCaretAfterPrefix(e: React.SyntheticEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    requestAnimationFrame(() => {
      if ((el.selectionStart ?? 0) < PREFIX.length) el.setSelectionRange(el.value.length, el.value.length);
    });
  }

  // помилка поля зникає, щойно людина почала його виправляти
  function onInput(e: FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement).name as FieldName;
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const found = validate(data, phone);
    setErrors(found);
    const first = ORDER.find((k) => found[k]);
    if (first) {
      (form.elements.namedItem(first) as HTMLInputElement | null)?.focus();
      return;
    }

    setState({ status: "sending", error: "" });
    try {
      const r = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, phone, email: (data.email ?? "").trim() }),
      });
      const j: { ok: boolean; error?: string } = await r.json();
      if (!j.ok) throw new Error(j.error ?? "Не вдалося надіслати заявку. Спробуйте ще раз.");
      setState({ status: "done", error: "" });
    } catch (err) {
      setState({
        status: "error",
        error: err instanceof TypeError
          ? "Немає зв'язку з сервером. Перевірте інтернет і спробуйте ще раз."
          : err instanceof Error ? err.message : "Не вдалося надіслати заявку. Спробуйте ще раз.",
      });
    }
  }

  if (state.status === "done")
    return (
      <div className="done" role="status">
        <p className="done-title">Заявку надіслано!</p>
        <p><strong>Нагадуємо:</strong> {date}, {place}.</p>
        <p>Будемо раді провести цей різдвяний час разом! До зустрічі! 🎄</p>
      </div>
    );

  return (
    <form onSubmit={onSubmit} onInput={onInput} className="form" id={id} noValidate>
      <label>Ім'я та прізвище дитини
        <input name="child" autoComplete="off" aria-invalid={!!errors.child} />
        <Err m={errors.child} />
      </label>
      <label>Вік дитини
        <input name="age" type="number" inputMode="numeric" min="7" max="14" aria-invalid={!!errors.age} />
        <Err m={errors.age} />
      </label>
      <label>Ваше ім'я та прізвище і ким ви доводитеся дитині (мама, тато, бабуся…)
        <input name="parent" autoComplete="name" aria-invalid={!!errors.parent} />
        <Err m={errors.parent} />
      </label>
      <label>Контактний номер телефону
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
        />
        <Err m={errors.phone} />
      </label>
      <label>Електронна пошта (за наявності)
        <input name="email" type="email" autoComplete="email" aria-invalid={!!errors.email} />
        <Err m={errors.email} />
      </label>
      <label>Адреса проживання
        <input name="address" autoComplete="street-address" aria-invalid={!!errors.address} />
        <Err m={errors.address} />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      {state.status === "error" && <p className="err" role="alert">{state.error}</p>}
      <button className="btn" disabled={state.status === "sending"}>
        {state.status === "sending" ? "Надсилаємо…" : "Записатися"}
      </button>
    </form>
  );
}
