# Sistema de diseño · Bautizo de Carlos Fermín

Link de Figma: [pendiente: se crea en el paso 5]
Fecha: 2026-12-12 · Versión: 1 (aprobada)

## 1. Dirección

**Brief.** Invitación web de una sola página para el bautizo de Carlos Fermín Bello Olivares, hijo de Fermín Adair Bello López y Ana Karla Olivares Valdez. Sábado 9 de enero de 2027: misa a las 11:00 en la Parroquia de San Rafael y comida a las 13:00 en Ahumados Papá Beto (Hidalgo 1503, col. San Rafael, Teziutlán, Puebla, frente a la iglesia). Unos 70 invitados, se abre casi siempre en celular desde WhatsApp. La acción principal es **confirmar asistencia por WhatsApp**. La invitación es personalizada por familia (solo el nombre; ellos avisan cuántos irán).

**Tono.** Celestial, sereno, familiar. Sí: luminoso, tierno, solemne. No: infantil de caricatura (nada de ositos ni biberones).

**Perillas**

| Perilla        | Valor | Por qué                                                                              |
| -------------- | ----- | ------------------------------------------------------------------------------------ |
| Formalidad     | 3     | Es un sacramento, pero la invitación es de familia a familia.                        |
| Densidad       | 1     | En móvil, una idea por pantalla; el scroll cuenta la historia.                       |
| Peso artístico | 4     | El arte (sobre, nubes, paloma, arco) es lo que la vuelve memorable.                  |
| Movimiento     | 5     | La apertura del sobre es el mensaje; Jonathan pidió mucha animación SVG.             |
| Variación      | 3     | Alterna bloques centrados (ceremoniales) con bloques asimétricos (itinerario, pase). |

**Dirección:** "Sobre celestial". Variante de _Ilustrado_ con temperatura de _Editorial_.

**Recursos artísticos (dos)**

1. **Ilustración propia**: sobre con sello de lacre, nubes en capas, paloma, concha bautismal y destellos, todo plano y con la paleta.
2. **Forma de marca: el arco**: arco de medio punto (como la puerta de una iglesia) que enmarca la foto de Carlos y reaparece como contenedor en padres/padrinos y en el pase.

**Movimiento de firma:** la apertura del sobre (sección 8).

**Detalles ocultos para los papás** (homenajes discretos, opcionales, aprobación pendiente): ver sección 7.4.

## 2. Color

Fondo marfil cálido, acento **azul cielo** (escala recalibrada el 12 dic 2026 con los azules de la invitación que hizo la mamá: cielos claros ligeramente turquesa, periwinkle de las hojas y azul marino del nombre) (decisión del cliente; la skill prefiere acentos cálidos, se acepta porque es el código de color del evento). El dorado **no es un segundo acento**: vive solo como tinta de arte (`art-gold`), nunca en texto ni en controles.

### 2.1 Primitivos

**Neutral (marfil cálido)**: escala por defecto de la skill.

| Token           | Hex     | Uso                                      | Contraste sobre 50 |
| --------------- | ------- | ---------------------------------------- | ------------------ |
| `--neutral-50`  | #FAF7F2 | fondo de página, papel de la tarjeta     | —                  |
| `--neutral-100` | #F3EEE6 | superficies alternas, interior del sobre | —                  |
| `--neutral-200` | #E6DED3 | divisores decorativos                    | 1.25               |
| `--neutral-300` | #D2C7B9 | bordes decorativos                       | 1.56               |
| `--neutral-400` | #A89C8D | solo decoración                          | 2.52               |
| `--neutral-500` | #857A6C | bordes de controles                      | 3.93               |
| `--neutral-600` | #6B6155 | texto secundario                         | 5.67               |
| `--neutral-700` | #544C43 | texto de apoyo                           | 7.89               |
| `--neutral-800` | #3A342E | superficies oscuras                      | 11.49              |
| `--neutral-900` | #26211D | texto principal                          | 14.91              |
| `--neutral-950` | #1A1613 | footer                                   | 16.82              |

**Accent (azul cielo)**

| Token          | Hex     | Uso                               | Contraste sobre neutral-50 |
| -------------- | ------- | --------------------------------- | -------------------------- |
| `--accent-50`  | #F1F9FF | lavado de cielo                   | 1.03                       |
| `--accent-100` | #E1F2FD | fondo de secciones "cielo"        | 1.07                       |
| `--accent-200` | #C9E5F8 | nubes, sobre                      | 1.22                       |
| `--accent-300` | #A7D0F0 | nubes de fondo, ilustración       | 1.52                       |
| `--accent-400` | #86B2E3 | ilustración, nunca texto          | 2.07                       |
| `--accent-500` | #6590D0 | íconos grandes decorativos        | 3.05                       |
| `--accent-600` | #4A72B6 | foco y bordes (texto: 700)        | 4.49                       |
| `--accent-700` | #365598 | CTA primario, titulares en acento | 6.75                       |
| `--accent-800` | #283F79 | hover del CTA                     | 9.46                       |
| `--accent-900` | #1D2E5D | cielo nocturno del sobre, pressed | 12.27                      |
| `--accent-950` | #131E3F | footer                            | 15.29                      |

**Arte dorado (solo ilustración)**

| Token            | Hex     | Uso                                                   |
| ---------------- | ------- | ----------------------------------------------------- |
| `--art-gold-200` | #EADFC4 | brillos sobre fondo oscuro                            |
| `--art-gold-300` | #D9C595 | inicial del sello, estrellas (6.8:1 sobre accent-900) |
| `--art-gold-400` | #C4A86A | filetes, marco del arco                               |
| `--art-gold-500` | #A88A4B | trazos finos sobre marfil (3.07:1, decorativo)        |

Semánticos de estado: `--success` #3F7A55, `--error` #A33A2E, `--warning` #9A6A12, `--info` = `--accent-600`. Solo para estados (copiado al portapapeles, error de enlace).

### 2.2 Tokens semánticos

| Token                    | Valor        | Contraste                        |
| ------------------------ | ------------ | -------------------------------- |
| `--color-bg`             | neutral-50   | —                                |
| `--color-surface`        | neutral-100  | —                                |
| `--color-surface-sky`    | accent-100   | —                                |
| `--color-text`           | neutral-900  | 14.91 sobre bg · 12.99 sobre sky |
| `--color-text-muted`     | neutral-600  | 5.67 sobre bg · 4.94 sobre sky   |
| `--color-border`         | neutral-300  | decorativo                       |
| `--color-border-strong`  | neutral-500  | 3.93                             |
| `--color-accent`         | accent-700   | 6.75 · 6.30 sobre sky            |
| `--color-accent-hover`   | accent-800   | 9.46                             |
| `--color-accent-pressed` | accent-900   | 12.0                             |
| `--color-on-accent`      | neutral-50   | 6.75 sobre accent-700            |
| `--color-focus`          | accent-600   | 4.49 (≥ 3:1)                     |
| `--color-art-gold`       | art-gold-400 | decorativo                       |

Proporción: 60 marfil · 30 cielo (100–300) · 10 azul 700 + destellos dorados.

## 3. Tipografía

| Familia                                          | Rol                            | Pesos                 |
| ------------------------------------------------ | ------------------------------ | --------------------- |
| **Cormorant Garamond** (tercera fuente, display) | nombre de Carlos, Display y H1 | 500, 600, 500 itálica |
| Poppins                                          | H2–H4                          | 600                   |
| Manrope                                          | texto, botones, etiquetas      | 400, 600              |

Por qué Cormorant: aporta lo solemne y "de papelería" que dos sans geométricas no dan; se limita a titulares grandes.

| Estilo                | Familia            | Peso        | Desktop | Mobile | Interlineado | Tracking               |
| --------------------- | ------------------ | ----------- | ------- | ------ | ------------ | ---------------------- |
| Display (nombre)      | Cormorant Garamond | 500         | 88      | 56     | 100 %        | -1 %                   |
| H1                    | Cormorant Garamond | 600         | 56      | 40     | 110 %        | -1 %                   |
| H2                    | Poppins            | 600         | 40      | 28     | 120 %        | -1 %                   |
| H3                    | Poppins            | 600         | 28      | 22     | 125 %        | 0                      |
| H4                    | Poppins            | 600         | 22      | 18     | 130 %        | 0                      |
| Script-like (itálica) | Cormorant Garamond | 500 itálica | 28      | 22     | 130 %        | 0                      |
| Bigger                | Manrope            | 400/600     | 18      | 18     | 150 %        | 0                      |
| Normal                | Manrope            | 400/600     | 16      | 16     | 150 %        | 0                      |
| Small                 | Manrope            | 400/600     | 14      | 14     | 150 %        | 0                      |
| Label                 | Manrope            | 600         | 12      | 12     | 140 %        | +8 %, mayúsculas       |
| Countdown             | Poppins            | 600         | 64      | 44     | 100 %        | -2 %, cifras tabulares |

Cormorant se ve más pequeña que Poppins al mismo tamaño: por eso Display y H1 suben respecto a la escala base. Texto corrido máximo 560 px (invitación, líneas cortas).

## 4. Espaciado y retícula

Escala (base 4): `--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-6` 24 · `--space-8` 32 · `--space-12` 48 · `--space-16` 64 · `--space-24` 96 · `--space-32` 128.

Padding de sección: Desktop 128 · Tablet 80 · Mobile 64 (el hero y el sobre ocupan `100svh`).

| Frame   | Tamaño      | Columnas | Margen | Gutter | Contenedor |
| ------- | ----------- | -------- | ------ | ------ | ---------- |
| Desktop | 1440 × 1024 | 12       | 120    | 24     | 1200       |
| Tablet  | 744 × 1133  | 8        | 32     | 24     | 680        |
| Mobile  | 402 × 874   | 4        | 20     | 16     | 362        |

Desktop no se estira a 1200 de contenido: la invitación vive en una columna central de 8 columnas (792 px) con arte que sangra a los lados. **Mobile es el diseño principal.**

## 5. Radios y sombras

Familia **amable**: `--radius-sm` 8 · `--radius-md` 16 · `--radius-lg` 24 · `--radius-full` 9999 (botones y etiquetas) · `--radius-arch` 999px 999px 24px 24px (arco: medio punto arriba).

Sombras con tinte `accent-950` (cielo, no negro):

| Token          | Valor                            |
| -------------- | -------------------------------- |
| `--shadow-sm`  | 0 1px 2px rgb(29 46 93 / 0.06)   |
| `--shadow-md`  | 0 4px 12px rgb(29 46 93 / 0.08)  |
| `--shadow-lg`  | 0 12px 32px rgb(29 46 93 / 0.10) |
| `--shadow-xl`  | 0 24px 48px rgb(29 46 93 / 0.12) |
| `--shadow-2xl` | 0 40px 80px rgb(29 46 93 / 0.16) |

Uso: `lg` en la tarjeta que sale del sobre y en el pase; `md` en tarjetas de evento. Máximo esos dos niveles.

## 6. Íconos

Heroicons Outline 24 (trazo 1.5); Solid para el estado activo de música.
Usados: `map-pin`, `clock`, `calendar-days`, `sparkles`, `gift`, `musical-note`, `speaker-x-mark`, `chat-bubble-left-right` (WhatsApp va con su logo de marca, no Heroicon), `ticket`, `arrow-down`, `photo`, `clipboard-document`, `check`.

## 7. Arte

### 7.1 Ilustraciones (SVG, capas separadas para animar)

- **Sobre**: cuerpo, solapa superior (pivote en el borde superior), interior marfil, sello de lacre `accent-700` con "C" en `art-gold-300`, filete dorado.
- **Nubes**: 3 capas (accent-100, 200, 300) con contorno suave, para parallax.
- **Paloma**: silueta plana `neutral-50` con sombra interior `accent-200`; alas en piezas separadas (aleteo).
- **Concha bautismal y destellos**: `art-gold-400`, destellos de 4 puntas.
- **Arco**: marco con filete `art-gold-400` de 1.5 px y un segundo arco desplazado 8 px.

### 7.2 Fotografía

Tratamiento único: recorte en arco (`--radius-arch`), leve calidez, sin filtros de color. Placeholders con etiqueta `[pendiente: foto …]`:

1. Hero: Carlos de frente, vertical 4:5, fondo claro.
2. Papás con Carlos, vertical 4:5.
3. Galería: 3–6 fotos (detalle de manos/pies, sonriendo, ropón).

### 7.3 Fondo

Degradado vertical suave `accent-100` → `neutral-50` (cielo hacia papel), nunca más de dos paradas. Grano de papel opcional al 3 %.

### 7.4 Detalles ocultos (propuesta, no obligatoria)

- **Papá (retro)**: tocar el sello 5 veces o el código Konami en escritorio hace que la paloma se vuelva pixel art 8 bits y aparezca "1UP · ¡Nuevo jugador se unió a la familia!". Homenaje genérico, sin personajes con marca (sin Mario ni Pac-Man literales).
- **Mamá**: un sinsajo estilizado (pájaro dorado en círculo, diseño propio) firmando el pie de página junto a "Que la suerte siempre esté de nuestro lado". Diseño propio, no el logo de la película.

### 7.5 Assets a exportar

sobre (5 capas), nubes (3), paloma (cuerpo + 2 alas), concha, destello, arco, sello, pájaro del pie, paloma pixel, OG image 1200 × 630 (sobre cerrado + "Bautizo de Carlos Fermín · 9 de enero").

## 8. Movimiento

Tokens: `--duration-fast` 150ms · `--duration-base` 250ms · `--duration-slow` 400ms · `--duration-reveal` 700ms · `--duration-signature` 1800ms · `--ease-out` cubic-bezier(0.22,1,0.36,1) · `--ease-in-out` cubic-bezier(0.65,0,0.35,1) · `--ease-in` cubic-bezier(0.55,0,1,0.45) · `--ease-back` cubic-bezier(0.34,1.56,0.64,1) (solo en la solapa y el sello) · `--stagger` 70ms · `--distance` 16px.

| Elemento                   | Disparador                                   | Propiedades                                                                                                                | Duración      | Curva                               | Retraso                                      | Reducido                    | Complejidad                |
| -------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------------------- | -------------------------------------------- | --------------------------- | -------------------------- |
| Sello (anticipación)       | carga                                        | escala 1 → 1.04 → 1, loop cada 2.5 s, 3 ciclos                                                                             | 1200 ms       | ease-in-out                         | 600 ms                                       | sin loop                    | CSS                        |
| Apertura del sobre (firma) | tap/clic en sello o botón "Abrir invitación" | sello se agrieta y cae (y +24, opacidad 0); solapa rotateX 0 → 180°; tarjeta sube (y 0 → -60 %); sobre baja y se desvanece | 1800 ms total | ease-back en solapa, ease-out resto | sello 0, solapa 200, tarjeta 700, sobre 1200 | fundido 300 ms al contenido | secuencia SVG + CSS/WAAPI  |
| Inicio de música           | mismo tap                                    | volumen 0 → 0.6                                                                                                            | 1500 ms       | lineal                              | 700 ms                                       | igual (no es movimiento)    | JS                         |
| Nubes                      | scroll                                       | translateY a 0.2 / 0.4 / 0.6 de la velocidad                                                                               | continuo      | —                                   | —                                            | estáticas                   | CSS scroll-driven / JS     |
| Paloma                     | entra en hero                                | vuela de izq. a der. en curva, aleteo 6 ciclos                                                                             | 2400 ms       | ease-in-out                         | 400 ms tras abrir                            | oculta en posición final    | SVG animado                |
| Arco de la foto            | entra en viewport                            | stroke-dashoffset 100 % → 0, luego foto fundido + escala 1.04 → 1                                                          | 900 + 500 ms  | ease-out                            | 0 / 600 ms                                   | foto visible, arco completo | SVG                        |
| Nombre "Carlos Fermín"     | tras paloma                                  | letras con opacidad y y 16 → 0 en cascada                                                                                  | 700 ms        | ease-out                            | stagger 40 ms                                | fundido 200 ms              | CSS                        |
| Revelados de sección       | entra en viewport                            | opacidad 0 → 1, y 16 → 0                                                                                                   | 700 ms        | ease-out                            | stagger 70 ms                                | sin y, fundido 200 ms       | CSS + IntersectionObserver |
| Cuenta regresiva           | cada segundo                                 | dígito sale hacia arriba, entra desde abajo                                                                                | 400 ms        | ease-out                            | —                                            | cambio directo              | CSS                        |
| Destellos                  | hover/loop                                   | escala 0.6 ↔ 1, rotación 0 → 45°                                                                                           | 2000 ms       | ease-in-out                         | aleatorio                                    | ocultos                     | CSS                        |
| Botón primario             | hover / press                                | fondo accent-700 → 800; press escala 0.97                                                                                  | 150 / 100 ms  | ease-out                            | —                                            | sin escala                  | CSS                        |
| Easter egg pixel           | 5 taps / Konami                              | paloma → pixel (steps(4)), "1UP" sube y desvanece                                                                          | 800 ms        | steps(4)                            | —                                            | solo texto                  | CSS sprite                 |

Reglas: un solo movimiento de firma; nada bloquea más de 400 ms salvo la apertura, que es opcional (hay enlace "Saltar animación" visible tras 1 s).

## 9. Componentes

**Base (sistema completo de la skill)**

- **Button**: primary (accent-700 / on-accent), secondary (borde accent-700, texto accent-700), tertiary (texto accent-700 subrayado), destructive (error; no se usa en la invitación). Tamaños sm 36 · md 44 · lg 52 de alto, padding horizontal 16/24/32, `radius-full`, ícono opcional 20. Estados: default, hover, pressed, focus (anillo 2 px accent-600 + 2 px de separación), disabled (neutral-200 / neutral-600), loading (spinner, texto oculto, ancho fijo).
- **Input, Textarea, Select, Checkbox**: alto 48, borde neutral-500, radio 8, etiqueta arriba, error abajo con ícono. No los usa la invitación (RSVP por WhatsApp); quedan en el sistema.
- **Tag**: label en mayúsculas sobre accent-100, texto accent-700, radio full.
- **Card**: surface, radio 16, padding 24, sombra md.
- **Nav**: no hay (una sola página). Se sustituye por el control flotante de música.
- **Footer**: accent-950, texto neutral-50 y neutral-300.

**Propios de la invitación**

- **EnvelopeIntro**: pantalla completa, sobre centrado (Mobile 320 px de ancho), "Para: {Familia}" en Cormorant itálica, botón primary lg "Abrir invitación" debajo del sobre (también abre al tocar el sello). Estados: cerrado, abriendo, abierto.
- **ArchPhoto**: foto con `radius-arch`, doble filete dorado. Variantes: hero (4:5), pequeña (padres/padrinos), placeholder.
- **CountdownUnit**: número (Countdown) + label (Días, Horas, Min, Seg). Estado final: "¡Hoy es el día!".
- **EventCard**: ícono, label (MISA / COMIDA), hora H3, lugar Bigger semibold, dirección Small muted, botones secondary sm "Cómo llegar" y tertiary "Agregar al calendario". Mapa embebido opcional debajo.
- **PeopleBlock**: título label ("Papás" / "Padrinos"), nombres en Cormorant itálica.
- **PassTicket**: boleto con muescas laterales, "Pase para {n} personas", nombre de la familia, CTA primary lg "Confirmar por WhatsApp". Estados: personalizado, genérico (sin nombre).
- **MusicToggle**: botón flotante 48 × 48, abajo a la derecha, nombre accesible "Pausar música"/"Reproducir música". Estado oculto si no hay canción.
- **InfoItem**: ícono + título + texto (vestimenta, regalos).

## 10. Accesibilidad

- Contrastes críticos: texto principal 14.91, muted 5.67 (4.94 sobre cielo), CTA 7.28, foco 5.36. Validados con WCAG 2.1.
- El sobre es un `button` real con texto; la invitación completa es accesible sin abrirlo (el contenido existe en el DOM, el sobre es una capa).
- La música nunca suena sin gesto; siempre hay control para pausarla.
- Áreas táctiles ≥ 44 px; la cuenta regresiva no se anuncia cada segundo (`aria-live` off, resumen en texto).
- `prefers-reduced-motion`: sin parallax, sin vuelo, sin apertura (fundido).

## 11. Pendientes

- `[pendiente: nombre de la madrina]`.
- `[pendiente: fotos]` hero, papás, galería.
- `[pendiente: canción]` (la música queda oculta mientras tanto).
- Mapas: Papá Beto https://maps.app.goo.gl/QmbJV9noH8bhiLzF9 (Hidalgo 1503, col. San Rafael, 19.8101264, -97.3621538) · Parroquia de San Rafael https://maps.app.goo.gl/QesrXTM9ZPR3TmWk7 (falta resolver coordenadas para el mapa embebido).
- Número de WhatsApp definitivo del papá (temporal: el de Jonathan).
- Aprobar los detalles ocultos (7.4) y la cita bíblica.
- Lista de familias.

### Textos propuestos

- Cita: _"Dejen que los niños vengan a mí, y no se lo impidan, porque el Reino de los Cielos pertenece a los que son como ellos."_ (Mateo 19, 14).
- Mensaje de los papás: _"Con la alegría de tenerlo en nuestros brazos, queremos presentarlo ante Dios y ante ustedes, nuestra familia. Nos encantaría que nos acompañen en el bautizo de nuestro hijo."_
- WhatsApp prellenado: _"Hola, somos {Familia}. Confirmamos nuestra asistencia al bautizo de Carlos Fermín ({n} personas)."_
