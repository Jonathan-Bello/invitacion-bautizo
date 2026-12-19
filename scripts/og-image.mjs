// Genera public/og-default.jpg (1200×630). Uso: node scripts/og-image.mjs
import sharp from "sharp";

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C9E5F8"/><stop offset="0.6" stop-color="#E1F2FD"/><stop offset="1" stop-color="#FAF7F2"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#sky)"/>
  <g fill="#FAF7F2" opacity="0.85">
    <circle cx="140" cy="500" r="50"/><circle cx="200" cy="470" r="64"/><circle cx="270" cy="490" r="56"/><rect x="100" y="500" width="220" height="50" rx="25"/>
    <circle cx="980" cy="150" r="40"/><circle cx="1030" cy="130" r="52"/><circle cx="1090" cy="148" r="44"/><rect x="940" y="150" width="200" height="40" rx="20"/>
  </g>
  <g transform="translate(160 150)">
    <rect width="300" height="210" rx="12" fill="#A7D0F0"/>
    <rect x="18" y="-30" width="264" height="190" rx="6" fill="#FAF7F2" stroke="#D9C595" stroke-width="2"/>
    <polygon points="0,0 156,118 0,210" fill="#C9E5F8"/><polygon points="300,0 144,118 300,210" fill="#C9E5F8"/>
    <polygon points="0,210 150,96 300,210" fill="#E1F2FD"/>
    <polygon points="0,0 300,0 150,130" fill="#86B2E3"/>
    <circle cx="150" cy="130" r="34" fill="#365598"/><circle cx="150" cy="130" r="26" fill="none" stroke="#D9C595" stroke-width="2"/>
    <path transform="translate(1.8 0)" d="M158.5 121.5A12 12 0 1 0 158.5 138.5" fill="none" stroke="#D9C595" stroke-width="3.6" stroke-linecap="round"/>
  </g>
  <text x="560" y="250" font-family="DejaVu Sans, sans-serif" font-size="22" letter-spacing="4" fill="#283F79" font-weight="bold">ESTÁS INVITADO AL BAUTIZO DE</text>
  <text x="560" y="345" font-family="DejaVu Serif, Georgia, serif" font-size="74" fill="#26211D">Carlos Fermín</text>
  <text x="560" y="420" font-family="DejaVu Serif, Georgia, serif" font-style="italic" font-size="40" fill="#283F79">Bello Olivares</text>
  <text x="560" y="500" font-family="DejaVu Sans, sans-serif" font-size="28" fill="#26211D" font-weight="bold">Sábado 9 de enero de 2027</text>
  <text x="560" y="540" font-family="DejaVu Sans, sans-serif" font-size="24" fill="#6B6155">Teziutlán, Puebla</text>
</svg>`;

await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile("public/og-default.jpg");
console.log("✓ public/og-default.jpg");
