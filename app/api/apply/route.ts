type Application = {
  child?: string;
  age?: string | number;
  parent?: string;
  phone?: string;
  email?: string;
  address?: string;
  website?: string; // honeypot
};

export async function POST(req: Request) {
  try {
    const d = (await req.json()) as Application;
    if (d.website) return Response.json({ ok: true });

    const required = ["child", "age", "parent", "phone", "address"] as const;
    if (required.some((k) => !String(d[k] ?? "").trim()))
      return Response.json({ ok: false, error: "Заповніть обов'язкові поля" }, { status: 400 });

    if (!/^\+38 0\d{2} \d{3} \d{2} \d{2}$/.test(String(d.phone)))
      return Response.json({ ok: false, error: "Некоректний номер телефону" }, { status: 400 });
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.email).trim()))
      return Response.json({ ok: false, error: "Некоректна електронна пошта" }, { status: 400 });

    const url = process.env.GOOGLE_SCRIPT_URL;
    if (!url) return Response.json({ ok: false, error: "Форма ще не підключена" }, { status: 500 });

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        child: d.child, age: d.age, parent: d.parent, phone: d.phone,
        email: d.email ?? "", address: d.address,
      }),
    });
    const text = (await res.text()).trim();
    if (!res.ok || text !== "ok") throw new Error("script: " + text.slice(0, 200));
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "Не вдалося надіслати. Спробуйте ще раз." }, { status: 500 });
  }
}