// Datos del evento. Lo marcado como [pendiente] falta confirmar con la familia.
export const BABY = {
  firstName: "Carlos",
  secondName: "Fermín",
  surnames: "Bello Olivares",
  fullName: "Carlos Fermín Bello Olivares",
} as const;

export const PARENTS = ["Fermín Adair Bello López", "Ana Karla Olivares Valdez"] as const;

export const GODPARENTS = ["Jonathan Alexis Bello López", "Karen Olivares Valdez"] as const;

// Sábado 9 de enero de 2027. Puebla está en UTC-6 todo el año.
export const EVENT_DATE_LABEL = "Sábado 9 de enero de 2027";
export const COUNTDOWN_TARGET = "2027-01-09T11:00:00-06:00";

export type EventPlace = {
  id: "mass" | "lunch";
  label: string;
  time: string;
  start: string;
  end: string;
  place: string;
  address: string;
  mapUrl: string;
  // Consulta para el mapa incrustado [pendiente: confirmar el pin exacto]
  embed: string;
  note?: string;
};

export const EVENTS: EventPlace[] = [
  {
    id: "mass",
    label: "Misa",
    time: "11:00 h",
    start: "20270109T170000Z",
    end: "20270109T183000Z",
    place: "Parroquia San Rafael Arcángel",
    address: "Av. Miguel Hidalgo 1404, Centro, 73800 Teziutlán, Puebla",
    mapUrl: "https://maps.app.goo.gl/QesrXTM9ZPR3TmWk7",
    embed: "Parroquia San Rafael, Av. Miguel Hidalgo 1404, 73800 Teziutlán, Puebla",
  },
  {
    id: "lunch",
    label: "Comida",
    time: "13:00 h",
    start: "20270109T190000Z",
    end: "20270110T000000Z",
    place: "Ahumados Papá Beto",
    address: "Av. Hidalgo 1503, col. San Rafael, Teziutlán, Puebla (frente a la parroquia)",
    mapUrl: "https://maps.app.goo.gl/QmbJV9noH8bhiLzF9",
    embed: "19.8101264,-97.3621538",
    note: "Comida tipo buffet · Duración aproximada: 5 horas",
  },
];

export const DRESS_CODE = "Formal";

// Cita bíblica (Mateo 19, 14) y mensaje de los papás
export const VERSE = {
  text: "Dejen que los niños vengan a mí, y no se lo impidan, porque el Reino de los Cielos pertenece a los que son como ellos.",
  source: "Mateo 19, 14",
};

export const PARENTS_MESSAGE =
  "Con la alegría de tenerlo en nuestros brazos, queremos presentarlo ante Dios y ante ustedes, nuestra familia. Este 9 de enero Carlos cumple su primer año y recibe el bautismo: nos encantaría que nos acompañen a celebrar su bautizo y su primer cumpleaños.";

// Ruta del audio en /public (ej. "/audio/ave-maria.mp3"). Vacío = el botón de música no aparece.
// [pendiente: canción]
export const MUSIC_SRC = "/audio/corazon-de-nino.mp3";
