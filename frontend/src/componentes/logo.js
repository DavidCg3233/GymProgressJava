// Geometría del logo GP (T-007-29 · DESIGN.md, sección 1), redibujado en SVG a partir
// del logo de David: una G y una P en itálica y una gráfica que sube, recortada en negativo.
//
// Las letras se dibujan derechas y se inclinan 20° con skewX. La gráfica se calcula ya
// inclinada, para que sus puntos sigan siendo círculos y no óvalos.

export const INCLINACION = 20
const K = Math.tan((INCLINACION * Math.PI) / 180)

// G: una C gruesa cuyo brazo de abajo llega hasta el asta de la P. P: el ojo macizo y el
// asta que baja más que la G. Un corte de 4 unidades las separa.
export const LETRAS =
  'M79 0H45A45 45 0 0 0 0 45V55A45 45 0 0 0 45 100H77V72H34A14 14 0 0 1 20 58V46.5A24 24 0 0 1 44 22.5H76.5Z' +
  'M81 16H124.5A30.5 30.5 0 0 1 124.5 77H101V122H81Z'

// Cinco puntos que suben en zigzag sobre el brazo de la G y el ojo de la P; el último, grande.
const NODOS = [
  [38, 88],
  [51, 80],
  [64, 85],
  [86, 54],
  [104, 61],
  [124, 37],
]
const redondear = (n) => Math.round(n * 100) / 100
export const PUNTOS = NODOS.map(([x, y]) => [redondear(x - K * y), y])
export const LINEA = PUNTOS.map((punto) => punto.join(',')).join(' ')
export const RADIO_NODO = 3.7
export const RADIO_FINAL = 7.6
export const GROSOR_LINEA = 3.4

// La caja del monograma ya inclinado, para centrarlo.
export const CAJA = { x: -23, y: 0, ancho: 163, alto: 122 }

// El ícono: un cuadro de 232 con el monograma al 70 % del ancho, centrado en su caja.
export const LADO = 232
export const RADIO_CUADRO = 52
export const CENTRADO = `translate(${LADO / 2 - (CAJA.x + CAJA.ancho / 2)} ${LADO / 2 - (CAJA.y + CAJA.alto / 2)})`
