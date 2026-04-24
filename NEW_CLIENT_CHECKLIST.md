# New Client Checklist

## Step 1: Add client to `data/clients.json`

Required fields:

- `businessName`
- `telegramChatIdEnv`
- `googleReviewUrl`
- `brandColor`
- `accentColor`
- `qrCard`
- `texts`

## Step 2: Add chat ID to `.env`

Example:

```env
NEW_CLIENT_CHAT_ID=123456789
```

## Step 3: Restart the server

```bash
Ctrl + C
npm start
```

## Step 4: Test the feedback page

```text
http://localhost:3000/?client=new-client
```

Test:

- 5 stars → Google Review
- 1 star → private form → Telegram message

## Step 5: Generate QR and PDF

```bash
node admin-tools/generate-qr.js new-client
```

Files will be in:

```text
output/
```

Send to client:

- `new-client-feedback-card.pdf`
- `new-client-qr.png`
- `new-client-link.txt`