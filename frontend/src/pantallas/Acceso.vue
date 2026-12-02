<script setup>
// Pantalla de acceso (T-006-14 · RNF-ACC-01).
import { ref } from 'vue'

import { entrar } from '../estado/acceso.js'

const identificador = ref('')
const contrasena = ref('')
const error = ref('')
const enviando = ref(false)

async function enviar() {
  error.value = ''
  enviando.value = true
  try {
    await entrar(identificador.value, contrasena.value)
  } catch (fallo) {
    // El servidor ya entrega un mensaje sin detalles técnicos (RNF-SEG-09).
    error.value = fallo.mensaje
    contrasena.value = ''
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <main class="pantalla acceso">
    <!-- T-007-15: la marca arriba, el formulario como un grupo. -->
    <!-- T-007-24: la marca grande arriba y el formulario abajo, donde llega el pulgar. -->
    <header class="acceso__marca">
      <span class="acceso__raya" aria-hidden="true"></span>
      <h1>GymProgress</h1>
      <p class="suave acceso__lema">Tus series, con o sin señal.</p>
    </header>

    <form class="tarjeta" @submit.prevent="enviar">
      <label class="campo">
        <span>Usuario o correo</span>
        <input
          v-model="identificador"
          type="text"
          autocomplete="username"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          required
        />
      </label>

      <label class="campo">
        <span>Contraseña</span>
        <input v-model="contrasena" type="password" autocomplete="current-password" required />
      </label>

      <p v-if="error" class="mensaje mensaje--error" role="alert">{{ error }}</p>

      <button class="boton boton--principal boton--ancho" type="submit" :disabled="enviando">
        {{ enviando ? 'Entrando…' : 'Entrar' }}
      </button>
    </form>

    <p class="suave acceso__nota">Las cuentas las crea el dueño de la app. Si olvidaste tu contraseña, pídele una temporal.</p>
  </main>
</template>

<style scoped>
.acceso {
  min-height: calc(100dvh - env(safe-area-inset-top));
  grid-template-rows: 1fr auto auto;
  padding-top: var(--espacio-8);
  padding-bottom: calc(var(--espacio-6) + env(safe-area-inset-bottom));
}

.acceso__marca {
  align-self: center;
  display: grid;
  gap: var(--espacio-2);
}

.acceso__raya {
  width: 28px;
  height: 3px;
  margin-bottom: var(--espacio-2);
  border-radius: 2px;
  background: var(--dorado);
}

.acceso__marca h1 {
  font-size: 44px;
  line-height: 48px;
  letter-spacing: -0.035em;
}

.acceso__lema {
  font-size: 17px;
}

.acceso form {
  padding: var(--espacio-5) var(--espacio-4) var(--espacio-4);
  gap: var(--espacio-4);
}

.acceso__nota {
  font-size: 13px;
  line-height: 18px;
}

/* En una pantalla grande (un portátil) todo va junto y centrado. */
@media (min-width: 600px) and (min-height: 640px) {
  .acceso {
    grid-template-rows: auto;
    align-content: center;
  }
}
</style>
