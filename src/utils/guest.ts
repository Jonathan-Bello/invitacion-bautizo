import type { GuestInfo } from "./whatsapp";

// El QR o el enlace de cada familia lleva sus datos en `?i=<token>`.
// Token = JSON {n: nombre, p: pases} en base64 seguro para URL.

export function encodeGuest(guest: GuestInfo): string {
  const json = JSON.stringify({ n: guest.name, p: guest.passes });
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeGuest(token: string | null): GuestInfo | null {
  if (!token) return null;
  try {
    const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes)) as { n?: unknown; p?: unknown };
    const name = typeof data.n === "string" ? data.n.trim().slice(0, 60) : "";
    const passes = Number(data.p);
    if (!name || !Number.isInteger(passes) || passes < 1 || passes > 20) return null;
    return { name, passes };
  } catch {
    return null;
  }
}
