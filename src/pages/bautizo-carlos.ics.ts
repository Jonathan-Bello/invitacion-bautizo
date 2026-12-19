import type { APIRoute } from "astro";
import { BABY, EVENTS } from "@data/event";

// Archivo de calendario con la misa y la comida (horas en UTC; Puebla es UTC-6)
export const GET: APIRoute = () => {
  const stamp = "20261212T000000Z";
  const events = EVENTS.map((event) =>
    [
      "BEGIN:VEVENT",
      `UID:${event.id}-bautizo-carlos@bautizo-carlos`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${event.start}`,
      `DTEND:${event.end}`,
      `SUMMARY:${event.label} · Bautizo y cumpleaños de ${BABY.firstName} ${BABY.secondName}`,
      `LOCATION:${event.place}\\, ${event.address.replace(/,/g, "\\,")}`,
      `URL:${event.mapUrl}`,
      "END:VEVENT",
    ].join("\r\n"),
  );

  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bautizo Carlos//ES",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="bautizo-carlos.ics"',
    },
  });
};
