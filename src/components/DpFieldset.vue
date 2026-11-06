<script setup lang="ts">
import { computed } from 'vue'
import { useDpForm } from '../composables/useDpFormContext'
import { htmlEscape } from '../helpers/util'

export interface DpFieldsetProps {
  name: string
  formName?: string
  label?: string
  disabled?: boolean
  required?: boolean
  dataAttr?: Record<string, string>
}

const props = withDefaults(defineProps<DpFieldsetProps>(), {
  formName: '',
  label: undefined,
  disabled: false,
  required: false,
  dataAttr: () => ({}),
})

const form = useDpForm()
const resolvedFormName = computed(() => form?.formName ?? props.formName)

const formId = computed(() =>
  resolvedFormName.value ? `${resolvedFormName.value}-${props.name}` : undefined,
)

const labelHtml = computed(() => htmlEscape(props.label ?? props.name))

const classes = computed(() => {
  let c = ''
  if (props.required) c += ' required'
  if (props.disabled) c += ' disabled'
  return c.trim()
})

const dataAttrs = computed(() => {
  const a: Record<string, string> = {}
  for (const [k, v] of Object.entries(props.dataAttr)) a[`data-${k}`] = String(v)
  return a
})
</script>

<template>
  <fieldset
    :id="formId"
    :name="name"
    :class="classes || undefined"
    v-bind="dataAttrs"
    :disabled="disabled || undefined"
  >
    <legend><span>{{ labelHtml }}</span></legend>
    <slot />
  </fieldset>
</template>