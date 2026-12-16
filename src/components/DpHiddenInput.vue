<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDpForm } from '../composables/useDpFormContext'
import { htmlEscape } from '../helpers/util'

export interface DpHiddenInputProps {
  name: string
  modelValue?: string | null
  formName?: string
  defaultValue?: string
}

const props = withDefaults(defineProps<DpHiddenInputProps>(), {
  modelValue: undefined,
  formName: '',
  defaultValue: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const form = useDpForm()
const internalValue = ref<string | null>(props.modelValue ?? null)

watch(() => props.modelValue, (v) => { internalValue.value = v ?? null })

if (form) {
  form.register({
    name: props.name,
    touch: () => {},
    validate: () => true,
    getValue: () => internalValue.value,
    getLabel: () => props.name,
    setValue: (v: unknown) => { internalValue.value = v as string },
    isDisabled: () => false,
  })
}

function onChange(event: Event) {
  const v = (event.target as HTMLInputElement).value
  internalValue.value = v
  emit('update:modelValue', v)
}

const resolvedFormName = computed(() => form?.formName ?? props.formName)
const formId = computed(() =>
  resolvedFormName.value ? `${resolvedFormName.value}-${props.name}` : undefined,
)
const value = computed(() => htmlEscape(internalValue.value ?? props.defaultValue ?? ''))
</script>

<template>
  <input
    :name="name"
    :id="formId"
    type="hidden"
    :value="value"
    @change="onChange"
  />
</template>