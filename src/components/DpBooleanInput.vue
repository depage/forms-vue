<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDpInput } from '../composables/useDpInput'
import { useDpForm } from '../composables/useDpFormContext'
import { htmlEscape } from '../helpers/util'

export interface DpBooleanInputProps {
  name: string
  modelValue?: boolean | null
  formName?: string
  label?: string
  labelHtml?: string
  title?: string
  lang?: string
  defaultValue?: boolean
  marker?: string
  required?: boolean
  disabled?: boolean
  errorMessage?: string
  helpMessage?: string
  helpMessageHtml?: string
  dataAttr?: Record<string, string>
  externalError?: string
}

const props = withDefaults(defineProps<DpBooleanInputProps>(), {
  modelValue: undefined,
  formName: '',
  label: undefined,
  labelHtml: '',
  title: '',
  lang: '',
  defaultValue: false,
  marker: '*',
  required: false,
  disabled: false,
  errorMessage: 'Please check this box if you want to proceed',
  helpMessage: '',
  helpMessageHtml: '',
  dataAttr: () => ({}),
  externalError: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const form = useDpForm()
const internalValue = ref<boolean | null>(props.modelValue ?? null)
const touched = ref(false)

watch(() => props.modelValue, (v) => { internalValue.value = v ?? null })

const isChecked = computed(() =>
  internalValue.value === true || (internalValue.value == null && props.defaultValue === true),
)

function validate(): boolean {
  const v = internalValue.value
  if (v === null) return !props.required
  return props.required ? v === true : true
}

if (form) {
  form.register({
    name: props.name,
    touch: () => { touched.value = true },
    validate,
    getValue: () => internalValue.value,
    getLabel: () => props.label ?? props.name,
    setValue: (v: unknown) => { internalValue.value = v as boolean },
    isDisabled: () => props.disabled,
  })
}

function onChange(event: Event) {
  touched.value = true
  const val = (event.target as HTMLInputElement).checked
  internalValue.value = val
  emit('update:modelValue', val)
}

function onBlur() {
  // validate on blur (matches depage jsValidation = "blur")
}

const errorVisible = computed(() => touched.value && !validate() && Boolean(props.errorMessage))

const resolvedFormName = computed(() => form?.formName ?? props.formName)
const formId = computed(() =>
  resolvedFormName.value ? `${resolvedFormName.value}-${props.name}` : undefined,
)
// boolean inputs use a special class scheme (input-boolean)
const classes = computed(() => {
  let c = 'input-boolean'
  if (props.required) c += ' required'
  if (props.disabled) c += ' disabled'
  if (touched.value && !validate()) c += ' error'
  return c.trim()
})
const labelHtml = computed(() => props.labelHtml || htmlEscape(props.label ?? props.name))
const markerHtml = computed(() => (props.required ? ` <em>${htmlEscape(props.marker)}</em>` : ''))
</script>

<template>
  <p :id="formId" :class="classes" :title="title || undefined" :lang="lang || undefined" v-bind="$attrs">
    <label>
      <input
        type="checkbox"
        :name="name"
        :checked="isChecked || undefined"
        value="true"
        :required="required || undefined"
        :disabled="disabled || undefined"
        @change="onChange"
      />
      <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
    </label>
    <span v-if="errorVisible || externalError" class="errormessage">{{ externalError || errorMessage }}</span>
    <span v-if="helpMessage" class="helpMessage">{{ helpMessage }}</span>
    <span v-else-if="helpMessageHtml" class="helpMessage" v-html="helpMessageHtml" />
  </p>
</template>