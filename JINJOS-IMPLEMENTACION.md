# Jinjos — implementación final

El propietario aprobó la composición y autorizó el push de feature/rareware y su integración en main para publicación.

## Comportamiento

- Al abrirse la carta, azul y verde entran volando desde lados opuestos y aterrizan juntos encima de la fotografía central. Se espera a que la portada sea visible para iniciar el vuelo.
- Permanecen ligados a la portada al bajar: no quedan fijos en una esquina del viewport.
- Al llegar a las ubicaciones, realizan una única bajada con giro. Azul aterriza sobre misa y verde sobre comida.
- Después del aterrizaje permanecen en sus tarjetas, incluso al volver a subir. El scroll no reinicia ni invierte las animaciones.
- El naranja saluda, descansa y salta al final de la página.
- Las posiciones se calculan desde elementos HTML. Los tres comparten un contexto WebGL y usan mixers y esqueletos independientes.
- Con movimiento reducido, los personajes aparecen directamente en reposo, sin vuelo ni giros.

## Archivos y recursos

- src/utils/fx/jinjos.ts: carga GLTFLoader, adaptación de metadatos N64, animación y estados.
- src/utils/fx/init.ts: montaje de Jinjos en lugar de paloma.
- src/utils/fx/dove.ts: eliminado después de sustituir su única importación.
- src/components/pages/home/HomeHero.astro: espacio inicial sobre la foto, eliminación de palomas SVG.
- src/components/pages/home/HomeEvents.astro: espacio sobre las tarjetas.
- src/components/ui/EventCard.astro: apoyos centrados de aterrizaje.
- src/layouts/Layout.astro: host WebGL compartido.
- src/layouts/Footer.astro: espacio para despedida naranja.
- public/models/jinjo/{blue,green,orange}-jinjo.glb: originales locales sin recolorear.
- public/models/jinjo/README.md: procedencia y condiciones de uso.

## Animaciones

Jinjo Idle, Jinjo Help (saludo adaptado), Jinjo Jump [0031, 0.75s], Jinjo Fly Start y Jinjo Fly End. No hay clip separado de vuelo continuo: se reutiliza Fly Start con trayectoria interpolada. Se conservan los materiales N64 unlit originales.

## Compatibilidad

Three.js r187 interpreta extras.pivot como su propio patrón de exportación. Estos GLB utilizan el campo para información de los huesos N64. El cargador renombra únicamente ese metadato antes de interpretar los nodos. Los binarios originales permanecen intactos.

Los límites se miden a partir de vértices en pose de reposo para apoyar las patas correctamente.

## Validación

- npm run build correcto. Astro Check: 0 errores y 0 warnings; 2 hints preexistentes (bloomStart y halfW). Vite avisa del tamaño de un chunk mayor de 500 kB.
- git diff --check correcto.
- Navegador local: WAITING antes de abrir, entrada HERO_FLYING y aterrizaje HERO_IDLE sobre la foto; sin errores registrados en consola.
- Revisión anterior: ambos en CARD_IDLE sobre las ubicaciones, permanencia al regresar a la portada y vista móvil de 390 x 844.
- Calendario, textos, WhatsApp y audio conservados. No se enviaron mensajes ni confirmaciones de asistencia.
- No se encontraron conexiones WebSocket en src.
- Pendientes de validación adicional: dispositivos físicos y preferencia de movimiento reducido del sistema. No bloquean la publicación autorizada.

Los recursos de Nostalgia64 se ofrecen para estudio educativo; esa disponibilidad no constituye por sí misma una licencia libre de redistribución. La procedencia está documentada junto a los archivos.
