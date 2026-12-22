import { computed, ref, watch, type Ref, type ComputedRef } from 'vue'
import { validatorFactory, type ValidatorSpec } from '../validators/validator'
import { Validator } from '../validators/base'
import { Email } from '../validators/email'
import { Tel } from '../validators/tel'
import { Url } from '../validators/url'
import { useDpForm } from './useDpFormContext'
import { htmlEscape } from '../helpers/util'

/**
 * Returns the default validator for an input type, mirroring the PHP
 * `Input::__construct()` which derives the validator from the element type.
 */
export function validatorForType(type: string): Validator {
  switch (type.toLowerCase()) {
    case 'email':
      return new Email()
    case 'url':
      return new Url()
    case 'tel':
      return new Tel()
    case 'number':
    case 'range':
      return validatorFactory('number')
    default:
      return new Validator()
  }
}

export interface InputTypeConfig {
  type: Ref<string>
  required: Ref<boolean>
  disabled: Ref<boolean>
  readonly: Ref<boolean>
  internalValue: Ref<unknown>
  defaultValue: Ref<unknown>
  defaultClasses?: Ref<string>
  skin?: Ref<string | undefined>
}

export interface InputResult {
  classes: ComputedRef<string>
  wrapperAttributes: ComputedRef<string>
  inputAttributes: ComputedRef<string>
  htmlValue: ComputedRef<string>
  htmlFormName: ComputedRef<string>
  validate: () => boolean
  markTouched: () => void
  errorMessageVisible: ComputedRef<boolean>
  /** Message to render as `.errormessage` (client or server-side). */
  errorText: ComputedRef<string>
}

/**
 * Shared rendering + validation state used by all input-type components.
 *
 * Mirrors the PHP `Abstracts\Input` (`htmlClasses`, `htmlWrapperAttributes`,
 * `htmlInputAttributes`, `htmlValue`) and `validate()` behaviour.
 *
 * Note: we intentionally do NOT emit `data-errormessage` (per the project
 * decision) — the error message is rendered directly by the component.
 */
export function useDpInput(
  props: {
    name: string
    class?: string
    title?: unknown
    lang?: string
    required?: boolean
    disabled?: boolean
    readonly?: boolean
    autofocus?: boolean
    autocapitalize?: boolean | null
    autocorrect?: boolean | null
    autocomplete?: boolean | string | null
    validator?: string | RegExp | ValidatorSpec | ((value: unknown) => boolean)
    errorMessage?: string
    defaultValue?: unknown
    skin?: string
    /** Server-side error for this field (shown regardless of `touched`). */
    externalError?: string
  },
  config: InputTypeConfig,
): InputResult {
  const form = useDpForm()
  const formName = computed(() => form?.formName ?? '')

  // ---- validation state ----
  const validator = ref<Validator>(
    props.validator
      ? validatorFactory(props.validator)
      : validatorForType(String(config.type?.value ?? '')),
  )
  const validated = ref(false)
  const valid = ref(true)
  // becomes true once the user has interacted with the field (input/change/blur)
  const touched = ref(false)

  function markTouched() {
    touched.value = true
  }

  function isEmpty(v: unknown): boolean {
    if (v === null || v === undefined) return true
    if (v === '') return true
    if (v === '0' || v === 0 || v === false) return false
    if (Array.isArray(v)) return v.length === 0
    return false
  }

  function validate(): boolean {
    validated.value = true
    const v = config.internalValue.value
    if (v === null || isEmpty(v)) {
      valid.value = !config.required.value
    } else {
      valid.value =
        validator.value.validate(v)
    }
    return valid.value
  }

  watch(config.required, validate)
  watch(() => props.validator, () => {
    validator.value = props.validator
      ? validatorFactory(props.validator)
      : validatorForType(String(config.type?.value ?? ''))
  })

  // ---- classes ----
  const classes = computed(() => {
    const type = String(config.type?.value ?? '').toLowerCase()
    let c = 'input-' + htmlEscape(type)
    if (config.required.value) c += ' required'
    if (config.disabled.value) c += ' disabled'
    if (config.readonly.value) c += ' readonly'
    if (props.externalError || (touched.value && !validate())) c += ' error'
    if (config.skin?.value) c += ' skin-' + htmlEscape(config.skin.value)
    if (props.class) c += ' ' + htmlEscape(props.class)
    return c.trim()
  })

  // ---- wrapper attributes ----
  const wrapperAttributes = computed(() => {
    let attrs = `id="${formName.value}-${props.name}" `
    attrs += `class="${classes.value}"`
    if (props.title) attrs += ` title="${htmlEscape(props.title)}"`
    if (props.lang) attrs += ` lang="${htmlEscape(props.lang)}"`
    return attrs
  })

  // ---- input attributes ----
  const inputAttributes = computed(() => {
    let attrs = ''
    if (config.required.value) attrs += ' required="required"'
    if (config.disabled.value) attrs += ' disabled="disabled"'
    if (config.readonly.value) attrs += ' readonly="readonly"'
    if (props.autofocus) attrs += ' autofocus="autofocus"'

    for (const name of ['autocapitalize', 'autocorrect'] as const) {
      const val = props[name]
      if (val != null) attrs += ` ${name}="${val ? 'on' : 'off'}"`
    }
    if (props.autocomplete != null) {
      if (typeof props.autocomplete === 'string') attrs += ` autocomplete="${htmlEscape(props.autocomplete)}"`
      else attrs += ` autocomplete="${props.autocomplete ? 'on' : 'off'}"`
    }
    return attrs
  })

  // ---- html value ----
  const htmlValue = computed(() =>
    htmlEscape(
      config.internalValue.value === null
        ? config.defaultValue.value ?? ''
        : config.internalValue.value,
    ),
  )

  const htmlFormName = computed(() => formName.value)

  const errorMessageVisible = computed(
    () =>
      (touched.value && !valid.value && Boolean(props.errorMessage)) ||
      Boolean(props.externalError),
  )

  // server-side errors take precedence — they are authoritative
  const errorText = computed(() => props.externalError || props.errorMessage || '')

  return {
    classes,
    wrapperAttributes,
    inputAttributes,
    htmlValue,
    htmlFormName,
    validate,
    markTouched,
    errorMessageVisible,
    errorText,
  }
}