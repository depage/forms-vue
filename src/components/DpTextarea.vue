<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDpInput } from '../composables/useDpInput'
import { useDpForm } from '../composables/useDpFormContext'
import { normalizeString, htmlEscape } from '../helpers/util'

export interface DpTextareaProps {
  name: string
  modelValue?: string | null
  formName?: string
  rows?: number | null
  cols?: number | null
  autogrow?: boolean
  label?: string
  labelHtml?: string
  title?: string
  lang?: string
  defaultValue?: string
  marker?: string
  placeholder?: string
  maxlength?: number | boolean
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
  externalError?: string
}

const props = withDefaults(defineProps<DpTextareaProps>(), {
  modelValue: undefined,
  formName: '',
  rows: null,
  cols: null,
  autogrow: false,
  label: undefined,
  labelHtml: '',
  title: '',
  lang: '',
  defaultValue: '',
  marker: '*',
  placeholder: undefined,
  maxlength: false,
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
  externalError: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const form = useDpForm()
const internalValue = ref<string | null>(props.modelValue ?? null)

watch(() => props.modelValue, (v) => { internalValue.value = v ?? null })

const config = {
  type: computed(() => 'textarea'),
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
    touch: () => ui.markTouched(),
    validate: () => ui.validate(),
    getValue: () => internalValue.value,
    getLabel: () => props.label ?? props.name,
    setValue: (v: unknown) => { internalValue.value = v as string },
    isDisabled: () => props.disabled,
  })
}

function onInput(event: Event) {
  const el = event.target as HTMLTextAreaElement
  const typed = normalizeString(el.value, props.normalize)
  internalValue.value = typed === '' ? null : typed
  emit('update:modelValue', typed)
  ui.markTouched()
  ui.validate()
}

function onBlur() {
  ui.markTouched()
  ui.validate()
}

const displayValue = computed(() =>
  htmlEscape(internalValue.value ?? props.defaultValue ?? ''),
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
      <textarea
        :name="name"
        :rows="rows == null ? undefined : rows"
        :cols="cols == null ? undefined : cols"
        :required="required || undefined"
        :disabled="disabled || undefined"
        :readonly="readonly || undefined"
        :autofocus="autofocus || undefined"
        :autocapitalize="autocapitalize == null ? undefined : autocapitalize ? 'on' : 'off'"
        :autocorrect="autocorrect == null ? undefined : autocorrect ? 'on' : 'off'"
        :autocomplete="autocomplete == null ? undefined : (typeof autocomplete === 'string' ? autocomplete : autocomplete ? 'on' : 'off')"
        :maxlength="typeof maxlength === 'number' && maxlength ? maxlength : undefined"
        :placeholder="placeholder || undefined"
        @input="onInput"
        @blur="onBlur"
      >{{ displayValue }}</textarea>
    </label>
    <span v-if="ui.errorMessageVisible.value" class="errormessage">{{ ui.errorText.value }}</span>
    <span v-if="helpMessage" class="helpMessage">{{ helpMessage }}</span>
    <span v-else-if="helpMessageHtml" class="helpMessage" v-html="helpMessageHtml" />
  </p>
</template>