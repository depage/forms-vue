<script setup lang="ts">
/**
 * DpStep — groups elements into a form step (mirrors the PHP `Step` element).
 * Unlike a fieldset, a step does not render its own container element; it
 * only renders its children. Use `active` to show/hide the step's fields.
 */
defineProps<{
  active?: boolean
}>()
</script>

<template>
  <slot v-if="active !== false" />
</template>