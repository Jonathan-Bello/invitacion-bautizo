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

## Revisión del diálogo en main

- Se revisó la web publicada a 390 x 844: llegada a la foto, aterrizaje en misa/comida y espacios libres para textos y botones.
- Solo el Jinjo azul abre el diálogo mediante un botón accesible; el verde y el naranja se probaron sin abrirlo. Se elimina la activación global con pointerdown para evitar diálogos al hacer scroll.
- Fondo negro al 90 %, texto blanco en mayúsculas y retrato original de diálogo del Jinjo azul, guardado en public/images/jinjo. Procedencia documentada en esa carpeta.
- Escritura progresiva y retrato animado únicamente durante la escritura. El Jinjo azul queda en una pose fija al terminar cada frase y vuelve a su comportamiento normal al cerrar el diálogo.
- Mostrar texto completa la frase; Siguiente avanza; Confirmar aparece al terminar la última frase. Escape cierra y el foco vuelve al botón del azul cuando sigue visible.
- La caja reserva el espacio del texto completo para evitar saltos al escribir. Probada a 390, 360 y 320 px de ancho; sin desbordamiento en la prueba de 320 x 568.
- Las animaciones de vuelo originales incluyen una espiral de rescate. Se compensa su desplazamiento dentro del modelo para que la trayectoria HTML controle su posición; así se evita el salto sobre el texto superior durante la entrada. Los clips originales y el único contexto WebGL se conservan.
- npm run build correcto tras los cambios; 0 errores y 0 warnings en Astro Check. Persisten 2 hints anteriores y el aviso de tamaño de un chunk de Vite.
- Navegador local: sin errores registrados en consola durante la revisión; retrato con animation-name jinjo-talk mientras escribe y none al terminar; cinco frases y acción final verificadas.
- Revisión aprobada posteriormente por el propietario para subir a main y publicar. Se conserva el cambio de comida tipo buffet ya existente en main.
