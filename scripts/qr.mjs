// Genera un QR por familia: node scripts/qr.mjs "Familia Pérez" 4
// o varios desde un CSV (nombre,pases):  node scripts/qr.mjs --csv familias.csv
// URL base: SITE_URL=https://tu-dominio.com (por defecto, el site de astro.config.mjs)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import QRCode from "qrcode";

const base = (process.env.SITE_URL ?? "https://carlos-fermin-bautizo.netlify.app").replace(/\/$/, "");
const args = process.argv.slice(2);

const encode = (name, passes) =>
  Buffer.from(JSON.stringify({ n: name, p: passes })).toString("base64url");

let guests = [];
if (args[0] === "--csv") {
  guests = readFileSync(args[1], "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^nombre\s*,/i.test(line))
    .map((line) => {
      const i = line.lastIndexOf(",");
      return [line.slice(0, i).replace(/^"|"$/g, "").trim(), Number(line.slice(i + 1))];
    });
} else if (args.length >= 2) {
  guests = [[args[0], Number(args[1])]];
} else {
  console.log(
    'Uso: node scripts/qr.mjs "Familia Pérez" 4  |  node scripts/qr.mjs --csv familias.csv',
  );
  process.exit(1);
}

mkdirSync("qr", { recursive: true });
for (const [name, passes] of guests) {
  if (!name || !Number.isInteger(passes) || passes < 1 || passes > 20) {
    console.error(`Omitido (datos inválidos): ${name} / ${passes}`);
    continue;
  }
  const url = `${base}/?i=${encode(name, passes)}`;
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
  console.log(`${name} (${passes}) → ${file}.png\n  ${url}`);
}
