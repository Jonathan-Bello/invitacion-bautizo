export type Guest = {
  slug: string;
  name: string;
  passes: number;
};

// Cada familia tiene su enlace: https://dominio/<slug>
// [pendiente: lista real de familias y pases]. Esta entrada es solo de ejemplo.
export const GUESTS: Guest[] = [{ slug: "familia-ejemplo", name: "Familia Ejemplo", passes: 4 }];
