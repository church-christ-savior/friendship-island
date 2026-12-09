# Острів дружби — лендінг різдвяної зустрічі

Запуск: `npm install && npm run dev` (TypeScript) → http://localhost:3000
Тексти, дата, місце, телефон: `lib/content.ts`. Стилі: `app/globals.css`.

## Заявки в Google Таблицю + лист на пошту
1. Створіть Google Таблицю, у першому рядку: Час | Батьки | Телефон | Дитина | Вік | Коментар.
2. Розширення → Apps Script, вставте:

```js
const EMAIL = "your@email.com"; // куди надсилати сповіщення
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  SpreadsheetApp.getActiveSheet().appendRow([new Date(), d.parent, d.phone, d.child, d.age, d.comment]);
  MailApp.sendEmail(EMAIL, "Нова заявка: " + d.child,
    `Батьки: ${d.parent}\nТелефон: ${d.phone}\nДитина: ${d.child}, ${d.age} р.\nКоментар: ${d.comment}`);
  return ContentService.createTextOutput("ok");
}
```
3. Deploy → New deployment → Web app → Execute as: Me, Access: Anyone. Скопіюйте URL.
4. Створіть `.env.local` з `GOOGLE_SCRIPT_URL=<цей URL>` (на хостингу — як змінну середовища).
# friendship-island
# friendship-island
# friendship-island
