<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDpInput } from '../composables/useDpInput'
import { useDpForm } from '../composables/useDpFormContext'
import { parseNumber, formatNumber, htmlEscape } from '../helpers/util'
import { NumberValidator } from '../validators/number'

export interface DpNumberInputProps {
  name: string
  modelValue?: number | null
  formName?: string
  min?: number | null
  max?: number | null
  step?: number | null
  label?: string
  labelHtml?: string
  title?: string
  lang?: string
  defaultValue?: number
  marker?: string
  inputType?: 'number' | 'range'
  required?: boolean
  readonly?: boolean
  disabled?: boolean
  autofocus?: boolean
  autocapitalize?: boolean | null
  autocorrect?: boolean | null
  autocomplete?: boolean | string | null
  errorMessage?: string
  helpMessage?: string
  helpMessageHtml?: string
  validator?: string | RegExp | ((value: unknown) => boolean)
  dataAttr?: Record<string, string>
  externalError?: string
}

const props = withDefaults(defineProps<DpNumberInputProps>(), {
  modelValue: undefined,
  formName: '',
  min: null,
  max: null,
  step: null,
  label: undefined,
  labelHtml: '',
  title: '',
  lang: '',
  defaultValue: 0,
  marker: '*',
  inputType: 'number',
  required: false,
  readonly: false,
  disabled: false,
  autofocus: false,
  autocapitalize: null,
  autocorrect: null,
  autocomplete: null,
  errorMessage: 'Please enter a valid number',
  helpMessage: '',
  helpMessageHtml: '',
  validator: undefined,
  dataAttr: () => ({}),
  externalError: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: number | null): void
}>()

const form = useDpForm()
const internalValue = ref<number | null>(props.modelValue ?? null)

watch(() => props.modelValue, (v) => { internalValue.value = v ?? null })

// number specific empty-check: allows 0
function isNumberEmpty(v: unknown): boolean {
  return v == null || v === ''
}

const config = {
  type: computed(() => props.inputType),
  required: computed(() => props.required),
  disabled: computed(() => props.disabled),
  readonly: computed(() => props.readonly),
  internalValue,
  defaultValue: computed(() => props.defaultValue),
  defaultClasses: computed(() => ''),
  skin: computed(() => undefined as string | undefined),
}

const ui = useDpInput(props, config)

// custom valiation honoring min/max via the Number validator
const numValidator = new NumberValidator()
function validate(): boolean {
  const v = internalValue.value
  const empty = v == null
  const req = props.required
  let ok = empty || numValidator.validate(v, { min: props.min, max: props.max })
  if (!req && empty) ok = true
  if (req && empty) ok = false
  return ok
}

if (form) {
  form.register({
    name: props.name,
    touch: () => ui.markTouched(),
    validate: () => validate(),
    getValue: () => internalValue.value,
    getLabel: () => props.label ?? props.name,
    setValue: (v: unknown) => { internalValue.value = v as number | null },
    isDisabled: () => props.disabled,
  })
}

function onInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  const parsed = raw === '' ? null : parseNumber(raw)
  internalValue.value = parsed
  emit('update:modelValue', parsed)
  ui.markTouched()
  ui.validate()
}

function onBlur() {
  ui.markTouched()
  ui.validate()
}

const displayValue = computed(() => {
  if (internalValue.value !== null) return formatNumber(internalValue.value, props.step)
  return formatNumber(props.defaultValue, props.step)
})

const errorVisible = computed(
  () => !validate() && internalValue.value !== null && Boolean(props.errorMessage),
)

const resolvedFormName = computed(() => form?.formName ?? props.formName)
const formId = computed(() =>
  resolvedFormName.value ? `${resolvedFormName.value}-${props.name}` : undefined,
)
const labelHtml = computed(() => props.labelHtml || htmlEscape(props.label ?? props.name))
const markerHtml = computed(() => (props.required ? ` <em>${htmlEscape(props.marker)}</em>` : ''))
</script>

<template>
  <p :id="formId" :class="ui.classes.value" :title="title || undefined" :lang="lang || undefined" v-bind="$attrs">
    <label>
      <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
      <input
        :name="name"
        :type="inputType"
        :value="displayValue"
        :min="min == null ? undefined : min"
        :max="max == null ? undefined : max"
        :step="step == null ? undefined : step"
        :required="required || undefined"
        :disabled="disabled || undefined"
        :readonly="readonly || undefined"
        :autofocus="autofocus || undefined"
        :autocapitalize="autocapitalize == null ? undefined : autocapitalize ? 'on' : 'off'"
        :autocorrect="autocorrect == null ? undefined : autocorrect ? 'on' : 'off'"
        :autocomplete="autocomplete == null ? undefined : (typeof autocomplete === 'string' ? autocomplete : autocomplete ? 'on' : 'off')"
        @input="onInput"
        @blur="onBlur"
      />
    </label>
    <span v-if="errorVisible || externalError" class="errormessage">{{ externalError || errorMessage }}</span>
    <span v-if="helpMessage" class="helpMessage">{{ helpMessage }}</span>
    <span v-else-if="helpMessageHtml" class="helpMessage" v-html="helpMessageHtml" />
  </p>
</template>