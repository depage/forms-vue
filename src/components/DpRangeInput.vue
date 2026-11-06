<script setup lang="ts">
import DpNumberInput from './DpNumberInput.vue'

const props = defineProps<{ name: string }>()
const emit = defineEmits<{
  (e: 'update:modelValue', value: number | null): void
}>()
</script>

<template>
  <DpNumberInput
    :name="name"
    input-type="range"
    v-bind="$attrs"
    @update:modelValue="emit('update:modelValue', $event)"
  />
</template>