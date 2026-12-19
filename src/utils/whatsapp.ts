import { BABY } from "@data/event";

// Número del papá (confirmaciones por WhatsApp)
export const WHATSAPP_NUMBER = "522311139775";

export type GuestInfo = {
  name: string;
};

export function getWhatsappUrl(guest?: GuestInfo) {
  const message = guest
    ? `Hola, somos ${guest.name}. Confirmamos nuestra asistencia al bautizo y primer cumpleaños de ${BABY.firstName} ${BABY.secondName}. Iremos ___ personas.`
    : `Hola, confirmo mi asistencia al bautizo y primer cumpleaños de ${BABY.firstName} ${BABY.secondName}. Iremos ___ personas.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
