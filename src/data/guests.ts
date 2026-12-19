export type Guest = {
  slug: string;
  name: string;
};

// Cada familia tiene su enlace: https://dominio/<slug>
// [pendiente: lista real de familias]. Esta entrada es solo de ejemplo.
export const GUESTS: Guest[] = [{ slug: "familia-ejemplo", name: "Familia Ejemplo" }];
