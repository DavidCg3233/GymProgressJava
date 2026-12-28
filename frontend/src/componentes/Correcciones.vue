<script setup>
// Series corregidas y sin confirmar: el valor de antes y el nuevo (RN-012-04, 06).
// La usan el cierre de la sesión y el aviso del Inicio.
const props = defineProps({
  titulo: { type: String, required: true },
  // [{ nombre, numero, antes, ahora }]
  lista: { type: Array, required: true },
})
</script>

<template>
  <div class="correcciones">
    <p>{{ props.titulo }}</p>
    <ul class="correcciones__lista">
      <li v-for="cambio in props.lista" :key="`${cambio.nombre}-${cambio.numero}`">
        <span class="suave">{{ cambio.nombre }}, serie&nbsp;{{ cambio.numero }}</span>
        <span class="numeros">
          {{ cambio.antes }} →
          <strong>{{ cambio.ahora }}</strong>
        </span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.correcciones {
  display: grid;
  gap: var(--espacio-2);
}

.correcciones p {
  margin: 0;
}

.correcciones__lista {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--espacio-2);
}

.correcciones__lista li {
  display: grid;
  gap: 2px;
}
</style>
