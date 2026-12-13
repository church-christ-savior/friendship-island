import {
    Bot,
    Context,
    session,
    SessionFlavor,
    Keyboard,
    InlineKeyboard,
  } from "grammy";
  
  import {
    initialSession,
    sessionStorage,
    type SessionData,
  } from "./telegram-session";
  
  import { RELATIONSHIP_OPTIONS, OTHER_RELATIONSHIP } from "./relationships";
  import { content as event } from "./content";
import { redis } from "./redis";
  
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
  const MY_REGISTRATIONS = "📋 Реєстраційні дані";

  type SavedRegistration = {
    requestId: string;
    child: string;
    age: string;
    parent: string;
    relationship: string;
    phone: string;
    email: string;
    address: string;
  };

  function consentKey(userId: number) {
    return `telegram:consent:${userId}`;
  }

  function registrationsKey(userId: number) {
    return `telegram:registrations:${userId}`;
  }

  async function getSavedRegistrations(userId: number) {
    return (await redis.get<SavedRegistration[]>(registrationsKey(userId))) ?? [];
  }

  async function saveRegistrationForUser(userId: number, session: SessionData) {
    const registrations = await getSavedRegistrations(userId);
    const saved: SavedRegistration = {
      requestId: session.requestId,
      child: session.child,
      age: session.age,
      parent: session.parent,
      relationship: session.relationship === OTHER_RELATIONSHIP
        ? session.customRelationship
        : session.relationship,
      phone: session.phone,
      email: session.email,
      address: session.address,
    };
    const updated = [saved, ...registrations.filter(item => item.requestId !== saved.requestId)].slice(0, 100);
    await redis.set(registrationsKey(userId), updated);
  }

  function registrationsKeyboard(registrations: SavedRegistration[]) {
    const keyboard = new InlineKeyboard();
    registrations.forEach((item) => {
      keyboard.text(`${item.child} · ${item.age} р.`, `registration:${item.requestId}`).row();
    });
    keyboard.text("🏠 Головне меню", "registrations:menu");
    return keyboard;
  }

  function registrationDetails(item: SavedRegistration) {
    return `📋 Реєстраційні дані дитини\n\n` +
      `👤 Дитина: ${item.child}\n` +
      `🎂 Вік: ${item.age}\n` +
      `👨‍👩‍👧 Представник: ${item.parent}\n` +
      `🤝 Ким доводиться: ${item.relationship}\n` +
      `📞 Телефон: ${item.phone}\n` +
      `📧 Електронна пошта: ${item.email || "Не вказано"}\n` +
      `📍 Адреса: ${item.address}`;
  }

  async function clearPromptMessages(ctx: BotContext) {
    const chatId = ctx.chat?.id;
    if (chatId) {
      for (const messageId of ctx.session.promptMessageIds ?? []) {
        try {
          await ctx.api.deleteMessage(chatId, messageId);
        } catch {
          // A prompt may already have been removed or may be too old to delete.
        }
      }
    }
    ctx.session.promptMessageIds = [];
  }

  async function clearUserAnswerMessages(ctx: BotContext) {
    const chatId = ctx.chat?.id;
    if (chatId) {
      for (const messageId of ctx.session.userAnswerMessageIds ?? []) {
        try {
          await ctx.api.deleteMessage(chatId, messageId);
        } catch {
          // Telegram may reject messages that are already deleted or too old.
        }
      }
    }
    ctx.session.userAnswerMessageIds = [];
  }

  async function replyPrompt<T extends { message_id: number }>(ctx: BotContext, send: () => Promise<T>) {
    await clearPromptMessages(ctx);
    const message = await send();
    ctx.session.promptMessageIds = [message.message_id];
    return message;
  }

  async function replyNotice<T extends { message_id: number }>(ctx: BotContext, send: () => Promise<T>) {
    const message = await send();
    ctx.session.promptMessageIds = [...(ctx.session.promptMessageIds ?? []), message.message_id];
    return message;
  }
  
  const mainKeyboard = new Keyboard()
    .text(REGISTER)
    .row()
    .text(MY_REGISTRATIONS)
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
  bot.use(async (ctx, next) => {
    if (ctx.message && ctx.session.step !== "menu" && ctx.session.step !== "done") {
      ctx.session.userAnswerMessageIds = [
        ...(ctx.session.userAnswerMessageIds ?? []),
        ctx.message.message_id,
      ];
    }
    await next();
  });
  
  async function showMenu(ctx: BotContext) {
    await clearPromptMessages(ctx);
    ctx.session = initialSession();
  
    const caption =
      "🎄 <b>Вітаємо на Острові Дружби!</b>\n\n" +
      "Запрошуємо дітей віком від 7 до 14 років " +
      "на особливу різдвяну зустріч!\n\n" +
      "🎁 Святкова атмосфера\n" +
      "✨ Незабутні пригоди\n" +
      "❤️ Нові друзі, радість та любов\n\n" +
      "🌐 <a href=\"https://island-friendship.space/\">" +
      "Наш офіційний сайт</a>\n\n" +
      "Для участі натисніть кнопку реєстрації.";
  
    try {
      await ctx.replyWithPhoto(
        "https://island-friendship.space/telegram-welcome.jpg",
        {
          caption,
          parse_mode: "HTML",
          reply_markup: mainKeyboard,
        }
      );
    } catch {
      console.error("[Telegram] Welcome photo failed");
  
      await ctx.reply(caption, {
        parse_mode: "HTML",
        reply_markup: mainKeyboard,
      });
    }
  }
  
  async function askChild(ctx: BotContext) {
    ctx.session.step = "child";
  
    await replyPrompt(ctx, () => ctx.reply(
      "👤 Крок 1 із 7\n\n" +
      "Введіть ім'я та прізвище дитини.",
      { reply_markup: navigation }
    ));
  }
  
  async function askAge(ctx: BotContext) {
    ctx.session.step = "age";
  
    await replyPrompt(ctx, () => ctx.reply(
      "🎂 Крок 2 із 7\n\nОберіть вік дитини.",
      { reply_markup: ageKeyboard }
    ));
  }
  
  async function askParent(ctx: BotContext) {
    ctx.session.step = "parent";
  
    await replyPrompt(ctx, () => ctx.reply(
      "👨‍👩‍👧 Крок 3 із 7\n\n" +
      "Вкажіть ваше ім'я та прізвище.",
      { reply_markup: navigation }
    ));
  }
  
  const relationshipKeyboard = new Keyboard();
  RELATIONSHIP_OPTIONS.forEach((option, index) => {
    relationshipKeyboard.text(option);
    if (index % 2 === 1) relationshipKeyboard.row();
  });
  relationshipKeyboard.row().text(BACK).text(CANCEL).resized();
  
  async function askRelationship(ctx: BotContext) {
    ctx.session.step = "relationship";
    await replyPrompt(ctx, () => ctx.reply("👨‍👩‍👧 Крок 4 із 7\n\nКим ви доводитеся дитині?", {
      reply_markup: relationshipKeyboard,
    }));
  }
  
  async function askCustomRelationship(ctx: BotContext) {
    ctx.session.step = "customRelationship";
    await replyPrompt(ctx, () => ctx.reply("Вкажіть, ким ви доводитеся дитині.", {
      reply_markup: navigation,
    }));
  }
  
  async function askPhone(ctx: BotContext) {
    ctx.session.step = "phone";
  
    await replyPrompt(ctx, () => ctx.reply(
      "📞 Крок 5 із 7\n\n" +
      "Введіть номер телефону або " +
      "скористайтеся кнопкою нижче.",
      { reply_markup: phoneKeyboard }
    ));
  }
  
  async function askEmail(ctx: BotContext) {
    ctx.session.step = "email";
  
    await replyPrompt(ctx, () => ctx.reply(
      "📧 Крок 6 із 7\n\n" +
      "Введіть електронну пошту.\n" +
      "Це поле необов'язкове.",
      { reply_markup: emailKeyboard }
    ));
  }
  
  async function askAddress(ctx: BotContext) {
    ctx.session.step = "address";
  
    await replyPrompt(ctx, () => ctx.reply(
      "📍 Крок 7 із 7\n\n" +
      "<b>Адреса проживання (місто, вулиця та номер будинку)</b>\n\n" +
      "Наприклад: Дрогобич, вул. Богдана Лепкого 29",
      { parse_mode: "HTML", reply_markup: navigation }
    ));
  }
  
  async function showConfirmation(ctx: BotContext) {
    ctx.session.step = "confirm";
  
    const s = ctx.session;
  
    await replyPrompt(ctx, () => ctx.reply(
      "📋 Перевірте дані реєстрації\n\n" +
      `👤 Дитина: ${s.child}\n\n` +
      `🎂 Вік: ${s.age}\n\n` +
      `👨‍👩‍👧 Представник: ${s.parent} — ${s.relationship === OTHER_RELATIONSHIP ? s.customRelationship : s.relationship}\n\n` +
      `📞 Телефон: ${s.phone}\n\n` +
      `📧 Пошта: ${s.email || "Не вказано"}\n\n` +
      `📍 Адреса: ${s.address}\n\n` +
      "Усі дані правильні?",
      { reply_markup: confirmKeyboard }
    ));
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

  bot.hears(MY_REGISTRATIONS, async (ctx) => {
    const registrations = ctx.from
      ? await getSavedRegistrations(ctx.from.id)
      : [];
    if (!registrations.length) {
      await replyPrompt(ctx, () => ctx.reply("Поки що у вас немає успішних реєстрацій через цього бота.", {
        reply_markup: new InlineKeyboard().text("🏠 Головне меню", "registrations:menu"),
      }));
      return;
    }
    await replyPrompt(ctx, () => ctx.reply("Оберіть дитину, щоб переглянути дані її реєстрації:", {
      reply_markup: registrationsKeyboard(registrations),
    }));
  });

  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;
    await ctx.answerCallbackQuery();

    try {
      if (data === "registrations:menu") {
        try {
          await ctx.deleteMessage();
        } catch {
          // Continue to the menu even if Telegram cannot remove the old message.
        }
        await showMenu(ctx);
        return;
      }

      if (data === "registrations:list" || data.startsWith("registration:")) {
        const registrations = await getSavedRegistrations(ctx.from.id);
        if (data === "registrations:list") {
          const text = registrations.length
            ? "Оберіть дитину, щоб переглянути дані її реєстрації:"
            : "Поки що у вас немає успішних реєстрацій через цього бота.";
          const keyboard = registrations.length
            ? registrationsKeyboard(registrations)
            : new InlineKeyboard().text("🏠 Головне меню", "registrations:menu");
          try {
            await ctx.editMessageText(text, { reply_markup: keyboard });
          } catch {
            try {
              await ctx.deleteMessage();
            } catch {
              // The old inline message can be unavailable or no longer deletable.
            }
            const message = await ctx.reply(text, { reply_markup: keyboard });
            ctx.session.promptMessageIds = [...(ctx.session.promptMessageIds ?? []), message.message_id];
          }
          return;
        }

        const requestId = data.slice("registration:".length);
        const registration = registrations.find(item => item.requestId === requestId);
        if (!registration) {
          await ctx.reply("Не вдалося знайти цю реєстрацію. Відкрийте список знову.", {
            reply_markup: new InlineKeyboard()
              .text("⬅️ До списку", "registrations:list")
              .row()
              .text("🏠 Головне меню", "registrations:menu"),
          });
          return;
        }

        const text = registrationDetails(registration);
        const keyboard = new InlineKeyboard()
          .text("⬅️ До списку", "registrations:list")
          .row()
          .text("🏠 Головне меню", "registrations:menu");
        try {
          await ctx.editMessageText(text, { reply_markup: keyboard });
        } catch {
          try {
            await ctx.deleteMessage();
          } catch {
            // The old inline message can be unavailable or no longer deletable.
          }
          const message = await ctx.reply(text, { reply_markup: keyboard });
          ctx.session.promptMessageIds = [...(ctx.session.promptMessageIds ?? []), message.message_id];
        }
        return;
      }

      await ctx.reply("Цей пункт уже недоступний. Поверніться до головного меню.", {
        reply_markup: new InlineKeyboard().text("🏠 Головне меню", "registrations:menu"),
      });
    } catch (error) {
      console.error("[Telegram] Callback handling failed", {
        data,
        errorName: error instanceof Error ? error.name : "UnknownError",
      });
      await ctx.reply("Не вдалося виконати дію. Скористайтеся кнопкою нижче або надішліть /start.", {
        reply_markup: new InlineKeyboard().text("🏠 Головне меню", "registrations:menu"),
      });
    }
  });
  
  bot.hears(REGISTER, async (ctx) => {
    await clearPromptMessages(ctx);
    const userId = ctx.from?.id;
    const hasConsent = ctx.session.consentGiven || Boolean(
      userId && await redis.get<boolean>(consentKey(userId))
    );
    ctx.session = initialSession();
    ctx.session.consentGiven = hasConsent;
    ctx.session.requestId = randomUUID();
    if (hasConsent) return askChild(ctx);

    ctx.session.step = "consent";
  
    await replyPrompt(ctx, () => ctx.reply(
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
    ));
  });
  
  bot.hears(CONSENT, async (ctx) => {
    if (ctx.session.step !== "consent") return;
    const userId = ctx.from?.id;
    if (userId) {
      await redis.set(consentKey(userId), true);
    }
    ctx.session.consentGiven = true;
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
      case "relationship":
        return askParent(ctx);
      case "customRelationship":
        return askRelationship(ctx);
      case "phone":
        return ctx.session.relationship === OTHER_RELATIONSHIP ? askCustomRelationship(ctx) : askRelationship(ctx);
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
      await replyNotice(ctx, () => ctx.reply(
        "❗ Введіть український номер телефону вручну."
      ));
      return;
    }
  
    ctx.session.phone = phone;
    await askEmail(ctx);
  });
  
  type RegistrationResponse = {
    ok?: boolean;
    saved?: boolean;
    requestId?: string;
    retryable?: boolean;
  };
  
  async function registrationRequest(
    action: "apply" | "status",
    s: SessionData
  ) {
    const url = (process.env.APP_URL ||
      "https://island-friendship.space").trim().replace(/\/+$/, "");
  
    const response = await fetch(`${url}/api/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action === "status"
        ? { action, requestId: s.requestId }
        : {
            action,
            source: "telegram",
            consent: "yes",
            requestId: s.requestId,
            child: s.child,
            age: s.age,
            parent: s.parent,
            relationship: s.relationship,
            customRelationship: s.customRelationship,
            phone: s.phone,
            email: s.email,
            address: s.address,
            website: "",
          }),
      cache: "no-store",
      signal: AbortSignal.timeout(action === "status" ? 8000 : 18000),
    });
  
    let result: RegistrationResponse;
    try {
      result = await response.json();
      if (!result || typeof result !== "object") {
        throw new Error("Invalid response");
      }
    } catch {
      console.error("[Telegram] Invalid API response", {
        action,
        status: response.status,
        contentType: response.headers.get("content-type"),
      });
      throw new Error("Invalid API response");
    }
  
    console.info("[Telegram] Registration API response", {
      action,
      status: response.status,
      ok: result.ok === true,
      saved: result.saved === true,
      requestIdMatches: result.requestId === s.requestId,
      retryable: result.retryable === true,
    });
  
    return {
      confirmed: response.ok && result.ok === true &&
        result.saved === true && result.requestId === s.requestId,
      rejected: response.status === 400 || response.status === 422,
    };
  }
  
  bot.hears(CONFIRM, async (ctx) => {
    if (ctx.session.step !== "confirm") return;
    const s = ctx.session;
    if (!s.requestId) {
      await replyNotice(ctx, () => ctx.reply("Сесія завершилася. Почніть реєстрацію знову.", {
        reply_markup: mainKeyboard,
      }));
      return;
    }
  
    await replyPrompt(ctx, () => ctx.reply("⏳ Зберігаємо вашу реєстрацію..."));
    let confirmed = false;
    let rejected = false;
  
    try {
      const previous = await registrationRequest("status", s);
      confirmed = previous.confirmed;
      if (!confirmed) {
        if (!s.relationship) {
          await replyNotice(ctx, () => ctx.reply("Потрібно уточнити ім’я представника та спорідненість."));
          return askParent(ctx);
        }
        const result = await registrationRequest("apply", s);
        confirmed = result.confirmed;
        rejected = result.rejected;
      }
    } catch (error) {
      console.error("[Telegram] Registration request failed", {
        errorName: error instanceof Error ? error.name : "UnknownError",
      });
    }
  
    if (!confirmed && !rejected) {
      try {
        confirmed = (await registrationRequest("status", s)).confirmed;
      } catch (error) {
        console.error("[Telegram] Status check failed", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
      }
    }
  
    if (!confirmed) {
      await replyNotice(ctx, () => ctx.reply(
        rejected
          ? "⚠️ Сервер не прийняв дані заявки. Перевірте введені дані та спробуйте ще раз."
          : "⚠️ Поки що не вдалося підтвердити збереження заявки.\n\n" +
            "Натисніть «Підтвердити реєстрацію» повторно.",
        { reply_markup: confirmKeyboard }
      ));
      return;
    }

    if (ctx.from) {
      try {
        await saveRegistrationForUser(ctx.from.id, s);
      } catch (error) {
        console.error("[Telegram] Could not save registration lookup data", {
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
      }
    }
  
    await clearPromptMessages(ctx);
    await clearUserAnswerMessages(ctx);
    ctx.session = initialSession();
    ctx.session.step = "done";
    await ctx.reply(
      "🎉 Ви успішно зареєстровані!\n\n" +
      "Дякуємо за реєстрацію на різдвяну зустріч " +
      "«Острів Дружби»!\n\n" +
      `📅 Дата й час: ${event.date}\n` +
      `📍 Місце: ${event.place}\n\n` +
      `🎭 Запрошення для батьків:\n${event.parentsInvite}\n\n` +
      "❤️ З нетерпінням чекаємо на вас!\n\n" +
      "🎄 Нехай це Різдво буде наповнене " +
      "радістю, любов'ю та Божим благословенням!",
      { reply_markup: new Keyboard().text(REGISTER).row().text(MY_REGISTRATIONS).row().text(MENU).resized() }
    );
  });
  
  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text.trim();
  
    if (text.length > 500) {
      await replyNotice(ctx, () => ctx.reply("❗ Повідомлення занадто довге."));
      return;
    }
  
    switch (ctx.session.step) {
      case "child": {
        if (text.split(/\s+/).length < 2) {
          await replyNotice(ctx, () => ctx.reply(
            "❗ Вкажіть ім'я та прізвище дитини."
          ));
          return;
        }
  
        ctx.session.child = text;
        return askAge(ctx);
      }
  
      case "age": {
        if (!/^(7|8|9|10|11|12|13|14)$/.test(text)) {
          await replyNotice(ctx, () => ctx.reply(
            "❗ Оберіть вік від 7 до 14 років."
          ));
          return;
        }
  
        ctx.session.age = text;
        return askParent(ctx);
      }
  
      case "parent": {
        if (text.split(/\s+/).length < 2) {
          await replyNotice(ctx, () => ctx.reply("❗ Вкажіть ім’я та прізвище дорослого."));
          return;
        }
  
        ctx.session.parent = text;
        ctx.session.relationship = "";
        ctx.session.customRelationship = "";
        return askRelationship(ctx);
      }
  
      case "relationship": {
        if (!RELATIONSHIP_OPTIONS.some(option => option === text)) {
          await replyNotice(ctx, () => ctx.reply("❗ Оберіть варіант із кнопок.", { reply_markup: relationshipKeyboard }));
          return;
        }
        ctx.session.relationship = text;
        ctx.session.customRelationship = "";
        return text === OTHER_RELATIONSHIP ? askCustomRelationship(ctx) : askPhone(ctx);
      }
  
      case "customRelationship": {
        if (!text) {
          await replyNotice(ctx, () => ctx.reply("❗ Вкажіть спорідненість."));
          return;
        }
        ctx.session.customRelationship = text;
        return askPhone(ctx);
      }
  
      case "phone": {
        const phone = normalizePhone(text);
  
        if (!phone) {
          await replyNotice(ctx, () => ctx.reply(
            "❗ Некоректний номер телефону.\n" +
            "Приклад: +380671234567"
          ));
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
  
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text)) {
          await replyNotice(ctx, () => ctx.reply(
            "❗ Некоректна електронна пошта."
          ));
          return;
        }
  
        ctx.session.email = text;
        return askAddress(ctx);
      }
  
      case "address": {
        if (text.length < 5) {
          await replyNotice(ctx, () => ctx.reply(
            "❗ Вкажіть місто, вулицю та номер будинку."
          ));
          return;
        }
  
        ctx.session.address = text;
        return showConfirmation(ctx);
      }
  
      default:
        await replyNotice(ctx, () => ctx.reply(
          "Скористайтеся кнопками меню.",
          { reply_markup: mainKeyboard }
        ));
    }
  });
