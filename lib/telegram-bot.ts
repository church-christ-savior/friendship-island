
import {
    Bot,
    Context,
    session,
    SessionFlavor,
    Keyboard,
  } from "grammy";
  
  import {
    initialSession,
    sessionStorage,
    type SessionData,
  } from "./telegram-session";
  
  import { randomUUID } from "node:crypto";
  
  type BotContext = Context & SessionFlavor<SessionData>;
  
  const token = process.env.TELEGRAM_BOT_TOKEN;
  
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is missing");
  }
  
  export const bot = new Bot<BotContext>(token);
  
  const REGISTER = "📝 Зареєструвати дитину";
  const CANCEL = "❌ Скасувати";
  const BACK = "⬅️ Назад";
  const SKIP = "Пропустити";
  const CONFIRM = "✅ Підтвердити реєстрацію";
  const EDIT = "✏️ Редагувати дані";
  const CONSENT = "✅ Погоджуюся";
  const MENU = "🏠 Головне меню";
  
  const mainKeyboard = new Keyboard()
    .text(REGISTER)
    .resized();
  
  const navigation = new Keyboard()
    .text(BACK)
    .text(CANCEL)
    .resized();
  
  const ageKeyboard = new Keyboard()
    .text("7").text("8").text("9").text("10")
    .row()
    .text("11").text("12").text("13").text("14")
    .row()
    .text(BACK).text(CANCEL)
    .resized();
  
  const phoneKeyboard = new Keyboard()
    .requestContact("📱 Поділитися номером телефону")
    .row()
    .text(BACK).text(CANCEL)
    .resized()
    .oneTime();
  
  const emailKeyboard = new Keyboard()
    .text(SKIP)
    .row()
    .text(BACK).text(CANCEL)
    .resized();
  
  const confirmKeyboard = new Keyboard()
    .text(CONFIRM)
    .row()
    .text(EDIT)
    .row()
    .text(CANCEL)
    .resized();
  
  bot.use(async (ctx, next) => {
    if (ctx.chat?.type !== "private") return;
    await next();
  });
  
  bot.use(
    session({
      initial: initialSession,
      storage: sessionStorage,
    })
  );
  
  async function showMenu(ctx: BotContext) {
    ctx.session = initialSession();
  
    await ctx.reply(
      "🎄 Вітаємо на Острові Дружби!\n\n" +
      "Запрошуємо дітей віком від 7 до 14 років " +
      "на особливу різдвяну зустріч!\n\n" +
      "🎁 Радість, нові друзі та незабутні моменти.\n\n" +
      "Для участі натисніть кнопку реєстрації.",
      { reply_markup: mainKeyboard }
    );
  }
  
  async function askChild(ctx: BotContext) {
    ctx.session.step = "child";
  
    await ctx.reply(
      "👤 Крок 1 із 6\n\n" +
      "Введіть ім'я та прізвище дитини.",
      { reply_markup: navigation }
    );
  }
  
  async function askAge(ctx: BotContext) {
    ctx.session.step = "age";
  
    await ctx.reply(
      "🎂 Крок 2 із 6\n\nОберіть вік дитини.",
      { reply_markup: ageKeyboard }
    );
  }
  
  async function askParent(ctx: BotContext) {
    ctx.session.step = "parent";
  
    await ctx.reply(
      "👨‍👩‍👧 Крок 3 із 6\n\n" +
      "Вкажіть ваше ім'я та прізвище " +
      "і ким ви доводитеся дитині.",
      { reply_markup: navigation }
    );
  }
  
  async function askPhone(ctx: BotContext) {
    ctx.session.step = "phone";
  
    await ctx.reply(
      "📞 Крок 4 із 6\n\n" +
      "Введіть номер телефону або " +
      "скористайтеся кнопкою нижче.",
      { reply_markup: phoneKeyboard }
    );
  }
  
  async function askEmail(ctx: BotContext) {
    ctx.session.step = "email";
  
    await ctx.reply(
      "📧 Крок 5 із 6\n\n" +
      "Введіть електронну пошту.\n" +
      "Це поле необов'язкове.",
      { reply_markup: emailKeyboard }
    );
  }
  
  async function askAddress(ctx: BotContext) {
    ctx.session.step = "address";
  
    await ctx.reply(
      "📍 Крок 6 із 6\n\n" +
      "Вкажіть адресу проживання.",
      { reply_markup: navigation }
    );
  }
  
  async function showConfirmation(ctx: BotContext) {
    ctx.session.step = "confirm";
  
    const s = ctx.session;
  
    await ctx.reply(
      "📋 Перевірте дані реєстрації\n\n" +
      `👤 Дитина: ${s.child}\n\n` +
      `🎂 Вік: ${s.age}\n\n` +
      `👨‍👩‍👧 Ким доводетесь: ${s.parent}\n\n` +
      `📞 Телефон: ${s.phone}\n\n` +
      `📧 Пошта: ${s.email || "Не вказано"}\n\n` +
      `📍 Адреса: ${s.address}\n\n` +
      "Усі дані правильні?",
      { reply_markup: confirmKeyboard }
    );
  }
  
  function normalizePhone(value: string) {
    let digits = value.replace(/\D/g, "");
  
    if (digits.length === 10 && digits.startsWith("0")) {
      digits = "38" + digits;
    }
  
    if (!/^380\d{9}$/.test(digits)) {
      return null;
    }
  
    return (
      `+38 ${digits.slice(2, 5)} ` +
      `${digits.slice(5, 8)} ` +
      `${digits.slice(8, 10)} ` +
      `${digits.slice(10, 12)}`
    );
  }
  
  bot.command("start", showMenu);
  bot.command("cancel", showMenu);
  
  bot.hears(MENU, showMenu);
  bot.hears(CANCEL, showMenu);
  
  bot.hears(REGISTER, async (ctx) => {
    ctx.session = initialSession();
    ctx.session.step = "consent";
    ctx.session.requestId = randomUUID();
  
    await ctx.reply(
      "🔐 Обробка персональних даних\n\n" +
      "Дані дитини та її представника " +
      "використовуються для організації заходу " +
      "та зв'язку з вами.\n\n" +
      "Підтвердіть, що ви є законним представником " +
      "дитини та погоджуєтеся на обробку даних.",
      {
        reply_markup: new Keyboard()
          .text(CONSENT)
          .row()
          .text(CANCEL)
          .resized(),
      }
    );
  });
  
  bot.hears(CONSENT, async (ctx) => {
    if (ctx.session.step !== "consent") return;
    await askChild(ctx);
  });
  
  bot.hears(EDIT, async (ctx) => {
    if (ctx.session.step !== "confirm") return;
    await askChild(ctx);
  });
  
  bot.hears(BACK, async (ctx) => {
    switch (ctx.session.step) {
      case "child":
        return showMenu(ctx);
      case "age":
        return askChild(ctx);
      case "parent":
        return askAge(ctx);
      case "phone":
        return askParent(ctx);
      case "email":
        return askPhone(ctx);
      case "address":
        return askEmail(ctx);
      case "confirm":
        return askAddress(ctx);
    }
  });
  
  bot.on("message:contact", async (ctx) => {
    if (ctx.session.step !== "phone") return;
  
    const phone = normalizePhone(
      ctx.message.contact.phone_number
    );
  
    if (!phone) {
      await ctx.reply(
        "❗ Введіть український номер телефону вручну."
      );
      return;
    }
  
    ctx.session.phone = phone;
    await askEmail(ctx);
  });
  
  bot.hears(CONFIRM, async (ctx) => {
    if (ctx.session.step !== "confirm") return;
  
    const s = ctx.session;
  
    try {
      await ctx.reply("⏳ Зберігаємо вашу реєстрацію...");
  
      const url =
        process.env.APP_URL ||
        "https://friendship-island.vercel.app";
  
      const response = await fetch(`${url}/api/apply`, {
        method: "POST",
  
        headers: {
          "Content-Type": "application/json",
        },
  
        body: JSON.stringify({
          action: "apply",
          requestId: s.requestId,
          child: s.child,
          age: s.age,
          parent: s.parent,
          phone: s.phone,
          email: s.email,
          address: s.address,
          website: "",
        }),
  
        signal: AbortSignal.timeout(20000),
      });
  
      const result = await response.json();
  
      if (
        !response.ok ||
        !result.ok ||
        !result.saved ||
        result.requestId !== s.requestId
      ) {
        throw new Error("Registration not confirmed");
      }
  
      ctx.session = initialSession();
      ctx.session.step = "done";
  
      await ctx.reply(
        "🎉 Ви успішно зареєстровані!\n\n" +
        "Дякуємо за реєстрацію на різдвяну зустріч " +
        "«Острів Дружби»!\n\n" +
        "❤️ З нетерпінням чекаємо на вас!\n\n" +
        "🎄 Нехай це Різдво буде наповнене " +
        "радістю, любов'ю та Божим благословенням!",
        {
          reply_markup: new Keyboard()
            .text(REGISTER)
            .row()
            .text(MENU)
            .resized(),
        }
      );
  
    } catch {
      await ctx.reply(
        "⚠️ Поки що не вдалося підтвердити " +
        "збереження заявки.\n\n" +
        "Натисніть «Підтвердити реєстрацію» повторно.",
        { reply_markup: confirmKeyboard }
      );
    }
  });
  
  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text.trim();
  
    if (text.length > 500) {
      await ctx.reply("❗ Повідомлення занадто довге.");
      return;
    }
  
    switch (ctx.session.step) {
      case "child": {
        if (text.split(/\s+/).length < 2) {
          await ctx.reply(
            "❗ Вкажіть ім'я та прізвище дитини."
          );
          return;
        }
  
        ctx.session.child = text;
        return askAge(ctx);
      }
  
      case "age": {
        if (!/^(7|8|9|10|11|12|13|14)$/.test(text)) {
          await ctx.reply(
            "❗ Оберіть вік від 7 до 14 років."
          );
          return;
        }
  
        ctx.session.age = text;
        return askParent(ctx);
      }
  
      case "parent": {
        if (text.length < 5) {
          await ctx.reply("❗ Вкажіть повні дані.");
          return;
        }
  
        ctx.session.parent = text;
        return askPhone(ctx);
      }
  
      case "phone": {
        const phone = normalizePhone(text);
  
        if (!phone) {
          await ctx.reply(
            "❗ Некоректний номер телефону.\n" +
            "Приклад: +380671234567"
          );
          return;
        }
  
        ctx.session.phone = phone;
        return askEmail(ctx);
      }
  
      case "email": {
        if (text === SKIP) {
          ctx.session.email = "";
          return askAddress(ctx);
        }
  
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
          await ctx.reply(
            "❗ Некоректна електронна пошта."
          );
          return;
        }
  
        ctx.session.email = text;
        return askAddress(ctx);
      }
  
      case "address": {
        if (text.length < 5) {
          await ctx.reply(
            "❗ Вкажіть повну адресу проживання."
          );
          return;
        }
  
        ctx.session.address = text;
        return showConfirmation(ctx);
      }
  
      default:
        await ctx.reply(
          "Скористайтеся кнопками меню.",
          { reply_markup: mainKeyboard }
        );
    }
  });
  