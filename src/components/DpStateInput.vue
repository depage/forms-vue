<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDpForm } from '../composables/useDpFormContext'
import { getStates, type StatesMap } from '../lists/states'
import { htmlEscape } from '../helpers/util'

export interface DpStateInputProps {
  name: string
  modelValue?: string | null
  formName?: string
  states?: string[]
  label?: string
  labelHtml?: string
  title?: string
  lang?: string
  defaultValue?: string
  marker?: string
  required?: boolean
  disabled?: boolean
  errorMessage?: string
  helpMessage?: string
  helpMessageHtml?: string
  dataAttr?: Record<string, string>
  externalError?: string
}

const props = withDefaults(defineProps<DpStateInputProps>(), {
  modelValue: undefined,
  formName: '',
  states: undefined,
  label: undefined,
  labelHtml: '',
  title: '',
  lang: '',
  defaultValue: '',
  marker: '*',
  required: false,
  disabled: false,
  errorMessage: 'Please choose a state',
  helpMessage: '',
  helpMessageHtml: '',
  dataAttr: () => ({}),
  externalError: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const form = useDpForm()
const internalValue = ref<string | null>(props.modelValue ?? null)
const touched = ref(false)

watch(() => props.modelValue, (v) => { internalValue.value = v ?? null })

// All states (flattened across countries), alphabetically sorted
const options = computed<Record<string, string>>(() => {
  const source = props.states ? getStates(props.states) : getStates()
  const flat: Record<string, string> = {}
  for (const country of Object.values(source)) {
    for (const [code, name] of Object.entries(country)) flat[code] = name
  }
  const sorted: Record<string, string> = {}
  for (const code of Object.keys(flat).sort((a, b) => flat[a].localeCompare(flat[b]))) {
    sorted[code] = flat[code]
  }
  sorted[''] = 'Please Select'
  return sorted
})

const effectiveValue = computed(() => internalValue.value ?? props.defaultValue ?? '')

function validate(): boolean {
  if (effectiveValue.value === '') return !props.required
  return Object.prototype.hasOwnProperty.call(options.value, effectiveValue.value)
}

if (form) {
  form.register({
    name: props.name,
    touch: () => { touched.value = true },
    validate,
    getValue: () => (effectiveValue.value === '' ? null : effectiveValue.value),
    getLabel: () => props.label ?? props.name,
    setValue: (v: unknown) => { internalValue.value = v as string },
    isDisabled: () => props.disabled,
  })
}

function onSelect(event: Event) {
  touched.value = true
  const v = (event.target as HTMLSelectElement).value
  internalValue.value = v
  emit('update:modelValue', v)
}

const errorVisible = computed(
  () => touched.value && !validate() && Boolean(props.errorMessage),
)
const resolvedFormName = computed(() => form?.formName ?? props.formName)
const formId = computed(() =>
  resolvedFormName.value ? `${resolvedFormName.value}-${props.name}` : undefined,
)
const labelHtml = computed(() => props.labelHtml || htmlEscape(props.label ?? props.name))
const markerHtml = computed(() => (props.required ? ` <em>${htmlEscape(props.marker)}</em>` : ''))

const classes = computed(() => {
  let c = 'input-state'
  if (props.required) c += ' required'
  if (props.disabled) c += ' disabled'
  if (touched.value && !validate()) c += ' error'
  c += ' skin-select'
  return c.trim()
})
const entries = computed(() => Object.entries(options.value))
</script>

<template>
  <p :id="formId" :class="classes" :title="title || undefined" :lang="lang || undefined" v-bind="$attrs">
    <label>
      <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
      <select :name="name" :required="required || undefined" :disabled="disabled || undefined" @change="onSelect">
        <option v-for="[code, name] in entries" :key="code" :value="code" :selected="String(code) === String(effectiveValue)">{{ name }}</option>
      </select>
    </label>
    <span v-if="errorVisible || externalError" class="errormessage">{{ externalError || errorMessage }}</span>
    <span v-if="helpMessage" class="helpMessage">{{ helpMessage }}</span>
    <span v-else-if="helpMessageHtml" class="helpMessage" v-html="helpMessageHtml" />
  </p>
</template>