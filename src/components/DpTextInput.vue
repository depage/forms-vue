<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDpInput } from '../composables/useDpInput'
import { useDpForm } from '../composables/useDpFormContext'
import { normalizeString, htmlEscape } from '../helpers/util'

export interface DpTextInputProps {
  name: string
  modelValue?: string | null
  formName?: string
  label?: string
  labelHtml?: string
  title?: string
  lang?: string
  defaultValue?: string
  marker?: string
  type?: string
  placeholder?: string
  maxlength?: number | boolean
  list?: Record<string, string> | string[]
  normalize?: boolean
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
}

const props = withDefaults(defineProps<DpTextInputProps>(), {
  modelValue: undefined,
  formName: '',
  label: undefined,
  labelHtml: '',
  title: '',
  lang: '',
  defaultValue: '',
  marker: '*',
  type: 'text',
  placeholder: undefined,
  maxlength: false,
  list: undefined,
  normalize: true,
  required: false,
  readonly: false,
  disabled: false,
  autofocus: false,
  autocapitalize: null,
  autocorrect: null,
  autocomplete: null,
  errorMessage: 'Please enter valid data',
  helpMessage: '',
  helpMessageHtml: '',
  validator: undefined,
  dataAttr: () => ({}),
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'input', value: string): void
}>()

const form = useDpForm()
const internalValue = ref<string | null>(props.modelValue ?? null)

watch(() => props.modelValue, (v) => { internalValue.value = v ?? null })

const config = {
  type: computed(() => props.type),
  required: computed(() => props.required),
  disabled: computed(() => props.disabled),
  readonly: computed(() => props.readonly),
  internalValue,
  defaultValue: computed(() => props.defaultValue),
  defaultClasses: computed(() => ''),
  skin: computed(() => undefined as string | undefined),
}

const ui = useDpInput(props, config)

if (form) {
  form.register({
    name: props.name,
    validate: () => ui.validate(),
    getValue: () => internalValue.value,
    getLabel: () => props.label ?? props.name,
    setValue: (v: unknown) => { internalValue.value = v as string },
    isDisabled: () => props.disabled,
  })
}

function onInput(event: Event) {
  const el = event.target as HTMLInputElement
  const typed = normalizeString(el.value, props.normalize)
  internalValue.value = typed === '' ? null : typed
  emit('update:modelValue', typed)
  emit('input', typed)
  ui.markTouched()
  ui.validate()
}

function onBlur() {
  // match PHP default jsValidation = "blur": validate when the field loses focus
  ui.markTouched()
  ui.validate()
}

// --- rendered pieces ---
const resolvedFormName = computed(() => form?.formName ?? props.formName ?? '')

const formId = computed(() =>
  resolvedFormName.value ? `${resolvedFormName.value}-${props.name}` : undefined,
)

const dataAttrString = computed(() => {
  let s = ''
  for (const [key, val] of Object.entries(props.dataAttr ?? {})) {
    s += ` data-${key}="${htmlEscape(String(val))}"`
  }
  return s
})

const listHtml = computed(() => {
  if (!props.list) return ''
  const fn = resolvedFormName.value
  let html = `<datalist id="${fn}-${props.name}-list">`
  if (Array.isArray(props.list)) {
    for (const option of props.list) html += `<option value="${htmlEscape(option)}">`
  } else {
    for (const [key, value] of Object.entries(props.list)) {
      html += `<option value="${htmlEscape(key)}" label="${htmlEscape(value)}">`
    }
  }
  html += `</datalist>`
  return html
})

const labelHtml = computed(() => props.labelHtml || htmlEscape(props.label ?? props.name))
const markerHtml = computed(() => (props.required ? ` <em>${htmlEscape(props.marker)}</em>` : ''))
const showList = computed(() => Boolean(props.list && resolvedFormName.value))
</script>

<template>
  <p
    :id="formId"
    :class="ui.classes.value"
    :title="title || undefined"
    :lang="lang || undefined"
    v-bind="$attrs"
  >
    <label>
      <span class="depage-label" v-html="`${labelHtml}${markerHtml}`" />
      <input
        :name="name"
        :type="type"
        :value="ui.htmlValue.value"
        :required="required || undefined"
        :disabled="disabled || undefined"
        :readonly="readonly || undefined"
        :autofocus="autofocus || undefined"
        :autocapitalize="autocapitalize == null ? undefined : autocapitalize ? 'on' : 'off'"
        :autocorrect="autocorrect == null ? undefined : autocorrect ? 'on' : 'off'"
        :autocomplete="autocomplete == null ? undefined : (typeof autocomplete === 'string' ? autocomplete : autocomplete ? 'on' : 'off')"
        :maxlength="typeof maxlength === 'number' && maxlength ? maxlength : undefined"
        :placeholder="placeholder || undefined"
        :pattern="(typeof validator === 'string' && validator.startsWith('/') && validator.endsWith('/')) ? validator.slice(1, -1) : undefined"
        :list="list ? (resolvedFormName ? resolvedFormName + '-' + name + '-list' : undefined) : undefined"
        @input="onInput"
        @blur="onBlur"
      />
      <span v-if="showList" v-html="listHtml" />
    </label>
    <span v-if="ui.errorMessageVisible.value" class="errormessage">{{ errorMessage }}</span>
    <span v-if="helpMessage" class="helpMessage">{{ helpMessage }}</span>
    <span v-else-if="helpMessageHtml" class="helpMessage" v-html="helpMessageHtml" />
  </p>
</template>