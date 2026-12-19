import type { GuestInfo } from "./whatsapp";

// El QR o el enlace de cada familia lleva sus datos en `?i=<token>`.
// Token = JSON {n: nombre} en base64 seguro para URL. Sin límite de personas: ellos avisan cuántos van.

export function encodeGuest(guest: GuestInfo): string {
  const json = JSON.stringify({ n: guest.name });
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
    const data = JSON.parse(new TextDecoder().decode(bytes)) as { n?: unknown };
    const name = typeof data.n === "string" ? data.n.trim().slice(0, 60) : "";
    if (!name) return null;
    return { name };
  } catch {
    return null;
  }
}
