<script setup>
// Pantalla de acceso (T-006-14 · RNF-ACC-01).
import { ref } from 'vue'

import Logo from '../componentes/Logo.vue'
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
    <!-- T-007-31: el ícono de la app y el nombre, como en el logo de David. -->
    <header class="acceso__marca">
      <Logo class="acceso__logo" :tamano="76" />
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

.acceso__logo {
  margin-bottom: var(--espacio-3);
}

/* El nombre en la letra de la marca, con el peso del logo de David: es el logotipo. */
.acceso__marca h1 {
  font-size: 40px;
  line-height: 44px;
  font-weight: 700;
  letter-spacing: -0.008em;
}

/* T-007-31 · La primera vez que se abre la app: el logo aparece y después el nombre.
 * Se ve una vez por sesión, así que puede durar un poco más que un toque. */
.acceso__marca > * {
  animation: presentar 520ms var(--curva) backwards;
}

.acceso__marca h1 {
  animation-delay: 70ms;
}

.acceso__lema {
  animation-delay: 140ms;
}

@keyframes presentar {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

.acceso__logo {
  animation-name: presentar-logo;
}

@keyframes presentar-logo {
  from {
    opacity: 0;
    transform: scale(0.92);
  }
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
