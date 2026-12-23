# Plan 007 — Rendimiento móvil de la home

Archivos y responsabilidades · Decisiones · Estrategia de verificación. El QUÉ y el POR QUÉ están en `spec.md`; nada aquí amplía el alcance aprobado.

## Archivos y responsabilidades

| Archivo | Responsabilidad en esta spec |
|---|---|
| `web/src/infrastructure/sanity/image-url.ts` | RF-2: anchos 480/640 en `RESPONSIVE_WIDTHS` (conservando 960–2000 y el tope por asset) y `.quality(85)` en todas las variantes. |
| `web/src/infrastructure/sanity/image-url.test.ts` | RF-2: prueba TDD actualizada (lista de anchos, q=85 en todas las URL, tope 2000). |
| `web/src/pages/index.astro`, `web/src/pages/en/index.astro` | RF-4: hero reestructurado a `<img>` decorativo con srcset/sizes compartidos con la primera tarjeta, `fetchpriority="high"`, `decoding="async"`; degradados a capa superpuesta; `mix-blend-mode: lighten` en el wrapper. |
| `web/src/components/HomeArtworkFeature.astro` | RF-3: `sizes` real del bloque de obra de la home (696 px en ≥1280, `calc(100vw - 3rem)` debajo). |
| `web/src/components/EditorialImage.astro` (contrato) y usos: `ArtworkContent`, `ArtworkCatalog`, `ArtworkCard`, `SeriesContent`, `ExhibitionContent`, `ExhibitionIndex` | RF-3: `sizes` reales por breakpoint en cada uso, validados en DevTools; sin cambios de contrato. |
| `web/src/components/ArtworkContent.astro` | RF-8: verificación de que la ampliada del visor sigue diferida (modal `hidden` + lazy); solo ajuste de `sizes` si procede. |
| `web/src/layouts/BaseLayout.astro` | RF-1 (enlaces de icono) y RF-5 (preloads de las cinco fuentes de la home vía el opt-in existente `preloadEditorialFonts`). |
| `web/public/favicon-48.png`, `web/public/apple-touch-icon.png` (nuevos) | RF-1: variantes ligeras generadas desde el PNG original; el original sale de `public/` (se archiva en `design/`). |
| `web/public/_headers` (nuevo) | RF-7: HSTS sin `preload`, X-Frame-Options DENY, COOP same-origin en `/*`. |
| `web/src/i18n/build-output.test.ts`, `web/src/components/catalog-components.test.ts` | RNF-5: pruebas actualizadas (lista de preloads de fuentes, atributos de imagen del hero/tarjetas). |

No hay cambios de dominio ni de mappers; no se toca `studio/`, `web/functions/`, ni `@theme`.

## Algoritmo del hero (RF-4), en pseudocódigo

```
wrapper div (posicionamiento vigente: absolute inset-y-0 right-0 w-full tablet:w-2/3 desktop:w-7/12)
  + style mix-blend-mode: lighten            // antes: dentro del background shorthand
  ├── img decorativo: alt="", aria-hidden via wrapper,
  │     srcset = image.srcSet (idéntico al de la primera tarjeta)
  │     sizes  = sizes de la primera tarjeta (compartido: dedupe garantizado)
  │     class  = absolute inset-0 h-full w-full object-cover
  │     style  = object-position: center 22%   // = background-position vigente
  │     fetchpriority="high" decoding="async" loading="eager"
  │     width/height = dimensiones del asset (ratio intrínseco)
  └── div degradados: los DOS linear-gradient vigentes, sin cambios de color/paradas
composición: wrapper(img+degradados) se mezcla lighten contra el fondo de sección #0e0e10
            = mismo composite que hoy [grad, grad, foto] → píxel idéntico
```

Justificación: el CSS `background-image` no admite srcset ni `fetchpriority`, descubre tarde y decodifica en hilo principal; el `<img>` responde al preload scanner, dedupe con la primera tarjeta (misma URL elegida) y decodifica fuera del hilo principal.

## Decisiones (con alternativa descartada)

1. **Hero → `<img>` en wrapper con blend**, en vez de (descartada) `image-set()` en background: soporte desigual, no deduplia con la primera tarjeta y no admite `fetchpriority`.
2. **`sizes` compartido con la primera tarjeta** (aprobado por la persona usuaria), en vez de sizes exactos por elemento: garantiza una única descarga en todos los viewports; sobreconsulta ≤ 48 px CSS en móvil, invisible tras degradados/blend.
3. **q=85 en todas las variantes** (mínimo exigido), en vez de q adaptativo por ancho: simplicidad y cumplimiento directo del requisito de calidad.
4. **Precargar las dos cursivas** (RF-5), en vez de dejarlas descubrir tarde: mismas 5 fuentes del diseño (no se elimina nada), bytes iguales reordenados; CLS ya es 0 y no se toca `font-display`.
5. **Favicon 48 + apple-touch 180** (aprobado), generados con un script único de System.Drawing (sin dependencias nuevas; no hay ImageMagick/PIL en la máquina), en vez de `sharp` como devDependency: evita tocar `package.json`/lockfile.
6. **HSTS sin `preload`** (aprobado): no compromete el dominio en hstspreload.org sin envío explícito.
7. **`_headers` en `web/public/`**: formato estándar de Cloudflare Pages; `astro preview` no lo aplica, se verifica en despliegue.
8. **La ampliada del visor no se toca estructuralmente** (RF-8): ya está diferida (modal `hidden` + `loading="lazy"`); se añade solo la verificación en red.

## Estrategia de verificación

- **TDD (Vitest)**: `image-url.test.ts` primero en rojo (480/640 + q=85), luego verde. Pruebas de build-output/componentes actualizadas en la misma tarea que el cambio que fijan.
- **Baseline y cierre con Lighthouse CLI** (misma versión 13.5.0 y configuración que las auditorías previas: Chrome local, 375×812/DPR 1, throttling `simulate`, preview del build) sobre `pnpm --dir web build` + `astro preview`; trazas guardadas; ES y EN. La tarea de 222 ms se atribuye desde la traza (EvaluateScript real vs decodificación de imagen vs inyección del borde; en producción se pide revisar Rocket Loader/Speed de Cloudflare con la persona usuaria).
- **Chrome DevTools**: 375/1280 px ES/EN sin overflow; `sizes` medidos contra el ancho renderizado real; Network: la primera obra se descarga una vez y sin w=1620 en móvil; la ampliada solo al abrir el visor; fuentes: 5 descargas únicas.
- **Comparación antes/después al 100 %** (RNF-1): capturas idénticas de viewport/zoom antes de empezar y al terminar, presentadas a la persona usuaria para su aceptación (hero esperado píxel-idéntico).
- **Cabeceras**: curl al despliegue de Pages con la persona usuaria (o instrucciones si el despliegue lo dispara su Git).
- **Gate**: `pnpm --dir web verify` tras cada tarea; MEMORY.md y tasks.md al cerrar.

## Cobertura RF → piezas

- RF-1: favicon + BaseLayout.
- RF-2: image-url.ts + test.
- RF-3: usos de EditorialImage (home, ficha, catálogos, índices) + DevTools.
- RF-4: index.astro ES/EN + Network + Lighthouse.
- RF-5: BaseLayout + pruebas de preloads.
- RF-6: trazas Lighthouse/DevTools del build; documentación en tasks.md/MEMORY.md.
- RF-7: `web/public/_headers`.
- RF-8: verificación en red del visor de ficha.
