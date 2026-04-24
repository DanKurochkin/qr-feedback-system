import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const clientsPath = path.join(__dirname, "data", "clients.json");

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function loadClients() {
  const raw = fs.readFileSync(clientsPath, "utf-8");
  return JSON.parse(raw);
}

function getClient(clientId) {
  const clients = loadClients();
  return clients[clientId] || null;
}

function safeText(value, fallback = "Not provided") {
  if (!value) return fallback;
  return String(value)
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 1200) || fallback;
}

function getRatingLabel(rating) {
  const number = Number(rating);
  return `${number}/5 ${"⭐".repeat(Math.max(0, Math.min(number, 5)))}`;
}

function getCategoryLabel(category) {
  const categories = {
    service: "Service",
    quality: "Product quality",
    cleanliness: "Cleanliness",
    waiting: "Waiting time",
    price: "Price",
    staff: "Staff behaviour",
    other: "Other"
  };

  return categories[category] || safeText(category, "Not selected");
}

app.get("/api/client/:clientId", (req, res) => {
  const client = getClient(req.params.clientId);

  if (!client || client.active === false) {
    return res.status(404).json({
      success: false,
      error: "Client not found."
    });
  }

  const publicClientData = {
    businessName: client.businessName,
    logoUrl: client.logoUrl,
    brandColor: client.brandColor,
    accentColor: client.accentColor,
    language: client.language,
    googleReviewUrl: client.googleReviewUrl,
    positiveThreshold: client.positiveThreshold || 4,
    texts: client.texts
  };

  return res.json({
    success: true,
    client: publicClientData
  });
});

app.post("/api/feedback", async (req, res) => {
  try {
    const {
      clientId,
      rating,
      category,
      issue,
      message,
      name,
      contact
    } = req.body;

    const client = getClient(clientId);

    if (!client || client.active === false) {
      return res.status(400).json({
        success: false,
        error: "Invalid client."
      });
    }

    const ratingNumber = Number(rating);

    if (!ratingNumber || ratingNumber < 1 || ratingNumber > 5) {
      return res.status(400).json({
        success: false,
        error: "Rating is required."
      });
    }

    const positiveThreshold = client.positiveThreshold || 4;

    if (ratingNumber >= positiveThreshold) {
      return res.json({
        success: true,
        type: "positive",
        googleReviewUrl: client.googleReviewUrl || null
      });
    }

    if (!message || String(message).trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: "Feedback message is too short."
      });
    }

    const chatIdEnvName = client.telegramChatIdEnv;

    if (!chatIdEnvName || !process.env[chatIdEnvName]) {
      return res.status(500).json({
        success: false,
        error: "Telegram chat ID is missing for this client."
      });
    }

    if (!process.env.TELEGRAM_BOT_TOKEN) {
      return res.status(500).json({
        success: false,
        error: "Telegram bot token is missing."
      });
    }

    const now = new Date().toLocaleString("en-GB", {
      timeZone: client.timezone || "Europe/Zagreb",
      hour12: false
    });

    const telegramMessage = `
🚨 New private customer feedback

🏪 Business: ${safeText(client.businessName)}
⭐ Rating: ${getRatingLabel(ratingNumber)}
📌 Category: ${getCategoryLabel(category)}
⚠️ Issue: ${safeText(issue, "Not selected")}

💬 Message:
${safeText(message)}

👤 Name: ${safeText(name)}
📞 Contact: ${safeText(contact)}

⏰ Time: ${now}
🔗 Client ID: ${safeText(clientId)}
    `.trim();

    const telegramUrl = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;

    const telegramResponse = await fetch(telegramUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        chat_id: process.env[chatIdEnvName],
        text: telegramMessage
      })
    });

    const telegramData = await telegramResponse.json();

    if (!telegramData.ok) {
      console.error("Telegram error:", telegramData);
      return res.status(500).json({
        success: false,
        error: "Could not send message to Telegram."
      });
    }

    return res.json({
      success: true,
      type: "private",
      message: "Feedback sent successfully."
    });

  } catch (error) {
    console.error("Server error:", error);

    return res.status(500).json({
      success: false,
      error: "Server error."
    });
  }
});

app.listen(PORT, () => {
  console.log(`QR Feedback System v2.1 is running on http://localhost:${PORT}`);
});