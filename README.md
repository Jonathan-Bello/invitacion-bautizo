# Bautizo de Carlos Fermín

## Link del proyecto publicado

[pendiente]

## Descripción

Invitación web de una sola página para el bautizo de Carlos Fermín Bello Olivares (9 de enero de 2027, Teziutlán, Puebla). Un sobre con sello de lacre se abre con animación SVG, aparece la invitación con cuenta regresiva, itinerario con mapas, vestimenta y confirmación por WhatsApp. Cada familia tiene su enlace personalizado.

## Rol

Desarrollador web y diseñador. Proyecto familiar.

## Tecnologías usadas

- Astro
- Tailwind CSS
- Web Components (sin librerías de animación)

## Requisitos

- Node.js 22.12 o superior (ver `.nvmrc`)
- npm
- Sin variables de entorno.

## Retos técnicos

- Secuencia de apertura del sobre con CSS y SVG (flap en 3D, sello, tarjeta que sube) que además permite el arranque de la música con el gesto del usuario.
- Invitaciones personalizadas por familia generadas estáticamente (`/<slug>`) desde `src/data/guests.ts`, sin servidor.
- Cuenta regresiva y revelados al hacer scroll con Web Components que sobreviven a las view transitions.
- Parallax de nubes con scroll-driven animations y alternativa para `prefers-reduced-motion`.
- Archivo `.ics` generado en build con la misa y la comida.

## Resultado

Invitación lista para compartir por WhatsApp, pensada primero para móvil, con foto, canción y lista de familias pendientes de recibir.

## Fecha de referencia

- Primer commit del repositorio: [pendiente].

## Notas para portafolio

- Categoría sugerida: `web`.
- ¿Destacado? No: es un proyecto familiar.
- ¿Entrada independiente? Sí.

## Créditos

Desarrollado por Jonathan Alexis Bello López.

---

## Cómo se edita

- Datos del evento, cita y mensaje: `src/data/event.ts`.
- Familias invitadas: `src/data/guests.ts` (cada una genera `https://dominio/<slug>`).
- Número de WhatsApp: `src/utils/whatsapp.ts`.
- Canción: pon el archivo en `public/audio/` y escribe su ruta en `MUSIC_SRC` (`src/data/event.ts`).
- Fotos: reemplaza los marcadores de `ArchPhoto` pasando `src` (formato WebP en `src/assets/imgs/home/`).
- Sistema de diseño: `docs/design-system.md`.

## QR por familia

`npm run qr -- "Familia Pérez"` genera `qr/familia-perez.png` y `.svg` con un enlace `/?i=<token>` que muestra el nombre y prellena el WhatsApp (ellos dicen cuántos irán, sin límite). Para varias familias: `npm run qr -- --csv familias.csv` (columna `nombre`). Define `SITE_URL` con el dominio final antes de imprimir.
