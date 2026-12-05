// Compartir texto desde el celular (spec 010, plan 010 sección 4.3).
//
// Con la hoja de compartir del iPhone se elige WhatsApp, Notas o "Copiar".
// Si no la hay, o el usuario la cierra, el texto se copia. No usa la red, así
// que funciona sin señal (RNF-010-01).
//
// Safari solo abre la hoja si se llama dentro del mismo toque: quien la use
// tiene que llamarla directamente desde el clic, sin esperar nada antes.

/**
 * Devuelve 'compartido', 'copiado' o 'fallo'. `navegador` se puede cambiar en
 * las pruebas; en la app es el del navegador.
 */
export async function compartirTexto(texto, navegador = globalThis.navigator) {
  if (typeof navegador?.share === 'function') {
    try {
      await navegador.share({ text: texto })
      return 'compartido'
    } catch {
      // Cerrada o rechazada: se copia, para que el texto no se pierda.
    }
  }
  try {
    await navegador.clipboard.writeText(texto)
    return 'copiado'
  } catch {
    return 'fallo'
  }
}
