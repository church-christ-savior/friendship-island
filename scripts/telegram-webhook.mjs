import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

const appUrl = (
  process.env.APP_URL ||
  "https://friendship-island.vercel.app"
).replace(/\/+$/, "");

if (!token || !secret) {
  console.error("❌ Telegram variables are missing");
  process.exit(1);
}

const webhookUrl = `${appUrl}/api/telegram`;

async function telegram(method, body = {}) {
  const response = await fetch(
    `https://api.telegram.org/bot${token}/${method}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(
      result.description || "Telegram API error"
    );
  }

  return result.result;
}

async function main() {
  const bot = await telegram("getMe");

  console.log("🤖 Бот:", bot.first_name);
  console.log("🔗 Username: @" + bot.username);

  await telegram("setWebhook", {
    url: webhookUrl,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    max_connections: 1,
    drop_pending_updates: false,
  });

  await telegram("setMyCommands", {
    commands: [
      {
        command: "start",
        description: "Головне меню",
      },
      {
        command: "cancel",
        description: "Скасувати реєстрацію",
      },
    ],
  });

  const info = await telegram("getWebhookInfo");

  console.log("✅ Webhook налаштовано");
  console.log("🌐 URL:", info.url);
  console.log(
    "📩 Pending updates:",
    info.pending_update_count
  );

  if (info.last_error_message) {
    console.log(
      "⚠️ Last error:",
      info.last_error_message
    );
  }

  console.log(
    `🚀 Відкрити бота: https://t.me/${bot.username}`
  );
}

main().catch((error) => {
  console.error(
    "❌",
    String(error.message).replaceAll(token, "[REDACTED]")
  );
  process.exit(1);
});
