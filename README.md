# QR Feedback System v2.1

This version includes the full commercial flow:

- Customisable feedback page
- 5-star rating
- 4–5 stars → Google Review
- 1–3 stars → private Telegram feedback
- One `clients.json` file for all clients
- Admin-only QR code generator
- Admin-only PDF feedback card generator

## 1. Start the system locally

```bash
npm install
npm start
```

Open:

```text
http://localhost:3000/?client=demo-cafe
```

## 2. Environment variables

Copy `.env.example` and rename the copy to `.env`.

Example:

```env
TELEGRAM_BOT_TOKEN=123456789:ABCDEF

DEMO_CAFE_CHAT_ID=123456789
DUNKIN_WURZBURG_CHAT_ID=123456789

PUBLIC_BASE_URL=http://localhost:3000
PORT=3000
```

For a real server, change `PUBLIC_BASE_URL`:

```env
PUBLIC_BASE_URL=https://feedback.yourdomain.com
```

## 3. Add a new client

Open:

```text
data/clients.json
```

Copy an existing client block and change:

- client ID
- business name
- Telegram env name
- Google Review link
- brand colours
- QR card text
- page texts

Then add the Telegram chat ID to `.env`.

Example:

```env
CAFE_BERLIN_CHAT_ID=123456789
```

## 4. Generate QR code and PDF card

After adding the client, run:

```bash
node admin-tools/generate-qr.js dunkin-wurzburg
```

or:

```bash
npm run generate:qr dunkin-wurzburg
```

The files will be created in:

```text
output/
```

Example output:

```text
output/dunkin-wurzburg-qr.png
output/dunkin-wurzburg-feedback-card.pdf
output/dunkin-wurzburg-link.txt
```

## 5. Generate QR files for all clients

```bash
npm run generate:all
```

## 6. What the customer sees

The customer only sees:

```text
QR code → feedback page → 5-star rating
```

They do not see:

- QR generator
- Telegram bot token
- chat IDs
- clients.json
- server config

## 7. What you send to the business owner

Send them:

- the PDF feedback card
- the QR PNG if they want to place it in their own design
- the feedback link
- a short instruction

Example:

```text
Here is your feedback QR card.

Please print the PDF and place it near the checkout or on the tables.

Happy customers are guided to leave a Google review.
Unhappy customers can send feedback privately to you before posting a public bad review.
```

## 8. Important

Never upload `.env` publicly.

Never place the Telegram bot token in frontend files.