/**
 * Anchos CSS reales por breakpoint del patrón editorial de figura en 7/12 columnas
 * (bloque curatorial de la home, visor de ficha de obra, imagen de serie y de
 * exposición). Especificación 007, RF-3: `sizes` reales en lugar de aproximaciones vw.
 *
 * - Escritorio (≥1280px): el contenedor se acota a 80 rem (`max-w-7xl`) con márgenes
 *   de 2 rem por lado y medianiles de 2 rem: 7/12 columnas ≈ 696 px fijos.
 * - Debajo de 1280px: columna única (móvil) o 8/8 columnas (tablet) con márgenes
 *   móviles de 1,5 rem por lado → `calc(100vw - 3rem)`.
 *
 * El fondo decorativo del hero de la home comparte este valor con el primer bloque
 * de obra para garantizar una única descarga de esa imagen por visita (RF-4).
 */
export const EDITORIAL_FEATURE_IMAGE_SIZES = '(min-width: 1280px) 696px, calc(100vw - 3rem)';
