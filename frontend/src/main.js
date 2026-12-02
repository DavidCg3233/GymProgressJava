import { registerSW } from 'virtual:pwa-register'
import { createApp } from 'vue'

import App from './App.vue'
import { vigilarActualizaciones } from './datos/actualizaciones.js'
import { estado, iniciarSincronizacion } from './estado/sesion.js'
import './estilos/fichas.css'
import './estilos/base.css'

createApp(App).mount('#app')

// Envía lo pendiente al volver la señal o al volver a la app (RF-006-16).
iniciarSincronizacion()

// Pide al navegador que no borre los datos del celular por falta de espacio (RNF-006-06).
navigator.storage?.persist?.()

// T-007-33: la app instalada se pone al día sola al volver a ella.
// Sin este registro propio, la versión vieja guardada seguía en pantalla tras publicar.
let vigilancia = null
registerSW({
  immediate: true,
  onRegisteredSW(_url, registro) {
    if (!registro) return
    vigilancia = vigilarActualizaciones({
      registro,
      documento: document,
      recargar: () => window.location.reload(),
      ocupado: () => estado.sesion !== null,
    })
  },
  // La versión nueva ya tomó el control: se recarga ahora o al salir de la sesión.
  onNeedReload() {
    if (vigilancia) vigilancia.alHaberVersionNueva()
    else window.location.reload()
  },
})
