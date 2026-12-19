// Genera el enlace personalizado y el mensaje de WhatsApp de cada invitado.
// Uso: SITE_URL=https://tu-sitio.netlify.app node scripts/links.mjs [data/invitados.csv]
// Entrada (CSV): nombre,telefono,pases   ·   Salida: data/invitados-enlaces.csv
import { readFileSync, writeFileSync } from "node:fs";

const base = (process.env.SITE_URL ?? "https://carlos-fermin-bautizo.netlify.app").replace(/\/$/, "");
const input = process.argv[2] ?? "data/invitados.csv";
const encode = (name, passes) => Buffer.from(JSON.stringify({ n: name, p: passes })).toString("base64url");
const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;

const rows = readFileSync(input, "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && !/^nombre\s*,/i.test(l))
  .map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));

const out = ["nombre,telefono,pases,enlace,enviar_por_whatsapp"];
for (const [name, phone, passes] of rows) {
  const n = Number(passes);
  const digits = (phone ?? "").replace(/\D/g, "");
  if (!name || !Number.isInteger(n) || n < 1 || n > 20) {
    console.warn(`Falta el número de pases de "${name}"; se omite.`);
    continue;
  }
  const link = `${base}/?i=${encode(name, n)}`;
  const text = `Hola ${name}, con mucho cariño los invitamos al bautizo y primer cumpleaños de Carlos Fermín. Aquí está su invitación: ${link}`;
  const wa = digits ? `https://wa.me/52${digits.slice(-10)}?text=${encodeURIComponent(text)}` : "";
  out.push([name, digits, n, link, wa].map(csv).join(","));
}
writeFileSync("data/invitados-enlaces.csv", out.join("\n") + "\n");
console.log(`${out.length - 1} enlaces → data/invitados-enlaces.csv`);
