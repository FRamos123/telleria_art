# Spec 007 — Rendimiento móvil de la home
Estado: implementada (pendiente de aceptación visual por la persona usuaria y de verificación de cabeceras en el despliegue)

## Contexto y objetivo

La auditoría Lighthouse móvil de la home en producción (`artelleria.com`) registra LCP 5,3 s, TBT 700 ms y CLS 0. El informe señala siete problemas concretos: favicon de 289 KB, srcset sin anchos pequeños y `sizes` aproximativos, descarga duplicada de la primera imagen de obra (w=960 y w=1620, 305 KB), elemento LCP sin prioridad de carga (el fondo decorativo del hero), cinco fuentes WOFF2 (~208 KB) con dos cursivas descubiertas tarde, una tarea larga de 222 ms atribuida a un script inline (la home no envía JavaScript) y ausencia de cabeceras de seguridad (HSTS, X-Frame-Options, COOP).

El objetivo es corregir esos siete problemas **sin cambiar el diseño visual** y **priorizando la calidad de imagen**, porque es el portfolio de un artista pictórico. El alcance es la home ES/EN y los mecanismos compartidos de imagen/favicon/fuentes; no rediseña ninguna pantalla ni altera paleta, tipografía o composición.

## Usuarios

- Personas visitantes en móvil (mayoría del tráfico) que esperan una carga rápida sin pérdida de calidad de obra.
- Coleccionistas e instituciones que examinan imágenes de obras al 100 % y amplían detalles.
- El artista, cuya obra debe verse con la máxima fidelidad permitida por la web.

## Historias de usuario

- **HU-1.** Como persona visitante en móvil, quiero que la imagen principal de la home cargue rápido y con calidad suficiente, para valorar la obra sin esperas ni degradación visible.
- **HU-2.** Como persona visitante, quiero que el navegador descargue cada imagen de obra una sola vez y al ancho correcto, para no gastar datos ni tiempo en duplicados.
- **HU-3.** Como persona visitante, quiero que la versión ampliada de una obra solo se descargue al abrir el visor, para no pagar bytes que aún no he pedido ver.
- **HU-4.** Como persona responsable del sitio, quiero cabeceras de seguridad estándar (HSTS, anti-clickjacking, COOP) en todo el sitio desplegado.

## Definiciones

- **Ancho real renderizado:** ancho CSS que ocupa la imagen en cada breakpoint según la composición vigente (tokens de `design/tokens.md`), verificado en DevTools; sirve para el atributo `sizes`.
- **Descarga duplicada:** el navegador solicita dos archivos distintos para la misma imagen de obra en la misma visita; se evita cuando dos usos de la misma obra comparten srcset y `sizes`.
- **Versión ampliada:** la imagen que solicita el visor Sala Oscura de la ficha de obra; debe permanecer diferida hasta la apertura del visor.
- **Comparación antes/después al 100 %:** capturas de la home antes y después del cambio, en los mismos viewports y zoom, presentadas a la persona usuaria para juzgar la fidelidad antes de dar la tarea por cerrada.

## Requisitos funcionales

- **RF-1. Favicon ligero.** **CUANDO** una persona visite cualquier página, **EL SISTEMA** servirá un favicon de tamaño y peso adecuados (variante ~48 px y variante 180 px para marcadores de iOS) en lugar del PNG de 289 KB; el archivo pesado dejará de ser accesible desde `public/`. El glifo y el diseño del icono no cambian.
- **RF-2. Srcset con anchos pequeños y calidad mínima.** **CUANDO** el sistema genere una imagen responsive de Sanity, **EL SISTEMA** incluirá variantes 480 y 640 además de las existentes, **conservando todas las resoluciones grandes** (hasta el máximo vigente) y aplicando una calidad mínima de 85 a todas las variantes.
- **RF-3. `sizes` reales.** **CUANDO** el sistema presente una imagen editorial, **EL SISTEMA** declarará en `sizes` el ancho CSS real por breakpoint (con `calc()`/px cuando el contenedor está acotado), verificado contra la composición renderizada, en lugar de aproximaciones en `vw` que sobreestiman la descarga.
- **RF-4. Hero sin duplicado y con prioridad LCP.** **CUANDO** la home presente el fondo decorativo del hero sobre la primera obra seleccionada, **EL SISTEMA** lo renderizará como imagen responsive que comparte srcset y `sizes` con la primera tarjeta de obra, con `fetchpriority="high"`, de modo que: (a) el navegador descargue esa obra una sola vez por visita, (b) el ancho solicitado sea el apropiado al viewport y (c) el elemento LCP se descubra con prioridad alta. La composición visual (encuadre, degradados y mezcla `lighten` contra el fondo de sección) debe permanecer píxel a píxel idéntica; solo cambia la técnica de marcado.
- **RF-5. Fuentes completas en la ruta crítica.** **CUANDO** la home se cargue, **EL SISTEMA** precargará las cinco fuentes WOFF2 que su diseño inicial utiliza (Bodoni Moda 400 e italic, Newsreader 400 e italic, Geist, todas en subconjunto latin), eliminando el descubrimiento tardío de las cursivas; no se elimina ni sustituye ninguna fuente del diseño vigente.
- **RF-6. Investigación y corrección del TBT.** **CUANDO** se analice la tarea larga de 222 ms, **EL SISTEMA** de la web se medirá sobre build de producción con trazas guardadas; **SI** la causa es un script inyectado por el borde de Cloudflare (p. ej. Rocket Loader) o por medición en modo desarrollo, **ENTONCES** se documentará y se propondrá/acompañará su corrección antes de dar la tarea por cerrada; no se añadirá JavaScript propio a la home.
- **RF-7. Cabeceras de seguridad.** **CUANDO** el sitio se publique en Cloudflare Pages, **EL SISTEMA** enviará en todas las rutas: `Strict-Transport-Security: max-age=31536000; includeSubDomains` (sin directiva `preload`), `X-Frame-Options: DENY` y `Cross-Origin-Opener-Policy: same-origin`.
- **RF-8. Ampliada solo al abrir el visor.** **MIENTRAS** el visor Sala Oscura permanezca cerrado, **EL SISTEMA** no solicitará la versión ampliada de la obra; **SI** se abre el visor, **ENTONCES** se solicitará en ese momento.

## Requisitos no funcionales

- **RNF-1. Sin cambio visual.** Ninguna pantalla cambia de diseño. El hero se verificará píxel a píxel contra la versión anterior; el resto de imágenes se verificará en comparación antes/después al 100 % (375×812 DPR 1 y 1280 px, ES y EN) presentada a la persona usuaria.
- **RNF-2. Calidad de imagen prioritaria.** No se elimina ninguna resolución grande del srcset; calidad mínima q=85; ninguna imagen se sirve por debajo de su densidad renderizada razonable; la ampliada del visor sigue cargando solo al abrirse.
- **RNF-3. Rendimiento medible.** Lighthouse CLI móvil (misma versión y configuración que la auditoría de referencia) sobre build de producción: objetivo LCP < 2,5 s, TBT < 200 ms, CLS 0, Rendimiento ≥ 90, Accesibilidad ≥ 95, SEO 100 en ES y EN. Se registra versión, configuración y resultados antes y después.
- **RNF-4. Sin JavaScript de cliente nuevo en la home.** La home sigue sin JS propio (solo JSON-LD); ninguna corrección introducirá hidratación, scripts de terceros ni dependencias nuevas.
- **RNF-5. Verificación estándar.** `pnpm --dir web verify` pasa tras cada tarea; las pruebas existentes que fijan atributos de imagen/preload se actualizan en la misma tarea que los cambia; las cabeceras se verifican en el despliegue de Pages (no en `astro preview`).
- **RNF-6. i18n.** Todos los cambios afectan por igual a ES y EN; no se añaden textos de interfaz (esta spec no introduce textos nuevos).

## Casos límite

| Situación | Comportamiento esperado |
|---|---|
| Obra sin imagen principal válida | No aparece en la selección; el hero omite el fondo (comportamiento vigente conservado). |
| Viewport donde hero y primera tarjeta resolverían anchos distintos | Hero y tarjeta comparten `sizes` (decisión aprobada): una sola descarga por visita, con sobreconsulta ≤ 48 px CSS en móvil, invisible tras los degradados. |
| Navegador sin soporte de `fetchpriority` | Atributo ignorado sin error; la imagen sigue cargando responsive. |
| Navegador sin soporte de `image-set`/CSS moderno no usado | No se usa CSS experimental nuevo: solo `<img>` estándar con srcset/sizes. |
| Fuentes latin-ext | No se precargan (no las usa la home); permanecen declaradas para el resto del sitio. |
| Cabeceras vistas en preview local | No aplican (`_headers` es de Pages); se verifica con curl en el despliegue de preview/producción. |
| Lighthouse sobre `astro dev` | Medición no válida; la TBT se mide siempre sobre build de producción. |
| Rocket Loader u otra optimización de Cloudflare activa | Se documenta y se pide desactivarla (inyecta JS en un sitio sin JS); no se compensa con código propio. |

## Fuera de alcance

- Cambios de paleta, tipografía, composición o contenidos de cualquier pantalla.
- Mejorar la nitidez del visor Sala Oscura (elevar su `sizes`/resolución de zoom) u optimizar páginas distintas de la home salvo por los mecanismos compartidos (srcset/sizes/favicon/fuentes/cabeceras).
- Comercio, precios o cualquier flujo no previsto por las specs vigentes.
- Optimización adicional de los archivos WOFF2 (subconjuntos por glifo) o reexportar fuentes: los archivos existentes se mantienen.
- Directiva `preload` de HSTS y envío a hstspreload.org (aplazado por decisión de la persona usuaria).

## Criterios de finalización

- [x] La home móvil descarga la primera obra **una sola vez** (verificado en Network) y ya no solicita w=1625 en móvil.
- [x] El elemento LCP de la home se descubre con `fetchpriority="high"` y es una imagen responsive con `sizes` real.
- [x] El srcset incluye 480/640 y conserva 960–máximo; todas las variantes llevan q=85.
- [x] Las cinco fuentes de la home están precargadas; el resto del sitio no cambia sus preloads.
- [x] El PNG de 289 KB ya no se sirve; el icono y el apple-touch-icon nuevos pesan órdenes de magnitud menos.
- [x] `_headers` publica HSTS (sin `preload`), X-Frame-Options y COOP, verificado en el build local (verificación con curl pendiente del despliegue de Pages).
- [x] La tarea de 222 ms está investigada y documentada (causa real: decodificación de la imagen de fondo en hilo principal + style/layout, sin JS propio; corrección aplicada y comprobación de Rocket Loader pedida a la persona usuaria para producción).
- [x] Lighthouse móvil ES/EN sobre build de producción: LCP 2,4 s (< 2,5 s), TBT 0 ms (< 200 ms), CLS 0, P 98 (≥ 90), A 100 (≥ 95), SEO 100.
- [ ] Comparación antes/después al 100 % presentada a la persona usuaria y aceptada por ella (presentada el 2026-12-23; a la espera de su aceptación).
- [x] `pnpm --dir web verify` en verde y MEMORY.md/tasks.md actualizados.

## Dudas abiertas

- (Ninguna: las cuatro decisiones abiertas se cerraron con la persona usuaria el 2026-12-23 — hero con `sizes` compartido con la primera tarjeta, favicon 48+180, HSTS sin `preload`, baseline medido en producción.)
