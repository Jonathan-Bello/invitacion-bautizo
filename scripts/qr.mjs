// Genera un QR por familia: node scripts/qr.mjs "Familia Pérez"
// o varios desde un CSV (nombre,telefono):  node scripts/qr.mjs --csv familias.csv
// URL base: SITE_URL=https://tu-dominio.com (por defecto, el site de astro.config.mjs)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import QRCode from "qrcode";

const base = (process.env.SITE_URL ?? "https://carlos-fermin-bautizo.netlify.app").replace(
  /\/$/,
  "",
);
const args = process.argv.slice(2);

const encode = (name) => Buffer.from(JSON.stringify({ n: name })).toString("base64url");

let guests = [];
if (args[0] === "--csv") {
  guests = readFileSync(args[1], "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^nombre\s*,/i.test(line))
    .map((line) => [line.split(",")[0].replace(/^"|"$/g, "").trim()]);
} else if (args.length >= 1) {
  guests = [[args[0]]];
} else {
  console.log(
    'Uso: node scripts/qr.mjs "Familia Pérez"  |  node scripts/qr.mjs --csv familias.csv',
  );
  process.exit(1);
}

mkdirSync("qr", { recursive: true });
for (const [name] of guests) {
  if (!name) continue;
  const url = `${base}/?i=${encode(name)}`;
  const file = `qr/${name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase()}`;
  const opts = {
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: "#26211d", light: "#faf7f2" },
  };
  writeFileSync(`${file}.svg`, await QRCode.toString(url, { ...opts, type: "svg" }));
  await QRCode.toFile(`${file}.png`, url, { ...opts, width: 800 });
  console.log(`${name} → ${file}.png\n  ${url}`);
}
