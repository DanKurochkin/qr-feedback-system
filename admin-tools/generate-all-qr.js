import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, "..");
const clientsPath = path.join(rootDir, "data", "clients.json");

const clients = JSON.parse(fs.readFileSync(clientsPath, "utf-8"));

for (const [clientId, client] of Object.entries(clients)) {
  if (client.active === false) continue;

  console.log(`\nGenerating QR for ${clientId}...`);
  const result = spawnSync("node", ["admin-tools/generate-qr.js", clientId], {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32"
  });

  if (result.status !== 0) {
    console.error(`Failed to generate QR for ${clientId}`);
  }
}