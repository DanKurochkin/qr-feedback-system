import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import QRCode from "qrcode";
import PDFDocument from "pdfkit";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, "..");
const clientsPath = path.join(rootDir, "data", "clients.json");
const outputDir = path.join(rootDir, "output");

const clientId = process.argv[2];

if (!clientId) {
  console.error("Please provide a client ID.");
  console.error("Example: node admin-tools/generate-qr.js dunkin-wurzburg");
  process.exit(1);
}

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const clients = JSON.parse(fs.readFileSync(clientsPath, "utf-8"));
const client = clients[clientId];

if (!client) {
  console.error(`Client "${clientId}" was not found in data/clients.json`);
  process.exit(1);
}

const publicBaseUrl = process.env.PUBLIC_BASE_URL || "http://localhost:3000";
const feedbackUrl = `${publicBaseUrl.replace(/\/$/, "")}/?client=${encodeURIComponent(clientId)}`;

const safeFileName = clientId.replace(/[^a-z0-9-_]/gi, "-").toLowerCase();
const qrPngPath = path.join(outputDir, `${safeFileName}-qr.png`);
const pdfPath = path.join(outputDir, `${safeFileName}-feedback-card.pdf`);
const txtPath = path.join(outputDir, `${safeFileName}-link.txt`);

const qrCard = client.qrCard || {};
const brandColor = client.brandColor || "#111827";
const accentColor = client.accentColor || "#6366f1";

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [17, 24, 39];

  return [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16)
  ];
}

function drawCenteredText(doc, text, y, options = {}) {
  doc
    .font(options.font || "Helvetica")
    .fontSize(options.size || 16)
    .fillColor(options.color || "#111827")
    .text(text, 42, y, {
      width: doc.page.width - 84,
      align: "center",
      lineGap: options.lineGap || 4
    });
}

async function generate() {
  await QRCode.toFile(qrPngPath, feedbackUrl, {
    width: 1100,
    margin: 2,
    color: {
      dark: "#111827",
      light: "#ffffff"
    }
  });

  fs.writeFileSync(txtPath, feedbackUrl, "utf-8");

  const doc = new PDFDocument({
    size: "A5",
    margin: 0
  });

  const stream = fs.createWriteStream(pdfPath);
  doc.pipe(stream);

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;

  doc.rect(0, 0, pageWidth, pageHeight).fill("#f8fafc");

  const [r, g, b] = hexToRgb(accentColor);
  doc.circle(20, 20, 170).fillOpacity(0.12).fill(`rgb(${r},${g},${b})`);
  doc.circle(pageWidth - 20, pageHeight - 20, 180).fillOpacity(0.10).fill(`rgb(${r},${g},${b})`);
  doc.fillOpacity(1);

  doc
    .roundedRect(28, 30, pageWidth - 56, pageHeight - 60, 24)
    .fill("#ffffff");

  doc
    .roundedRect(28, 30, pageWidth - 56, pageHeight - 60, 24)
    .lineWidth(1)
    .stroke("#e5e7eb");

  drawCenteredText(doc, client.businessName || clientId, 64, {
    font: "Helvetica-Bold",
    size: 18,
    color: brandColor
  });

  drawCenteredText(doc, qrCard.headline || "How was your experience?", 104, {
    font: "Helvetica-Bold",
    size: 25,
    color: "#111827"
  });

  drawCenteredText(doc, "★ ★ ★ ★ ★", 166, {
    font: "Helvetica-Bold",
    size: 29,
    color: "#f59e0b"
  });

  drawCenteredText(doc, qrCard.subheadline || "Scan the QR code and give us feedback.", 216, {
    font: "Helvetica",
    size: 14,
    color: "#4b5563",
    lineGap: 5
  });

  doc.image(qrPngPath, pageWidth / 2 - 105, 278, {
    width: 210,
    height: 210
  });

  drawCenteredText(doc, qrCard.smallText || "Good feedback helps us. Criticism goes privately to the manager.", 515, {
    font: "Helvetica",
    size: 12,
    color: "#4b5563",
    lineGap: 4
  });

  doc
    .roundedRect(82, pageHeight - 82, pageWidth - 164, 36, 18)
    .fill(brandColor);

  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#ffffff")
    .text(qrCard.bottomText || "Takes less than 30 seconds.", 88, pageHeight - 70, {
      width: pageWidth - 176,
      align: "center"
    });

  doc.end();

  await new Promise((resolve) => stream.on("finish", resolve));

  console.log("Generated files:");
  console.log(`QR PNG: ${qrPngPath}`);
  console.log(`PDF card: ${pdfPath}`);
  console.log(`Feedback link: ${feedbackUrl}`);
}

generate().catch((error) => {
  console.error("Could not generate QR files:", error);
  process.exit(1);
});