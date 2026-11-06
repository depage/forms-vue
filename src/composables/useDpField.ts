import { computed, ref, watch, type Ref } from 'vue'
import { Validator, validatorFactory } from '../validators/validator'

export interface FieldOptions {
  required?: boolean
  validator?: string | RegExp | ((value: unknown) => boolean)
  // per-type empty-check override (value, defaultValue-aware)
}

export type IsEmptyFn = (value: unknown) => boolean

/**
 * Holds the validation + typecast state for a single input, mirroring the PHP
 * `Abstracts\Input` semantics.
 */
export function useDpField(opts: FieldOptions & { isEmpty?: IsEmptyFn }) {
  const value = ref<unknown>(null)
  const validated = ref(false)
  const valid = ref(true)
  const validator = ref<Validator>(validatorFactory(opts.validator))

  const required = computed(() => opts.required === true)

  function isEmptyFn(v: unknown): boolean {
    if (opts.isEmpty) return opts.isEmpty(v)
    if (v === null || v === undefined) return true
    if (v === '') return true
    if (v === '0' || v === 0 || v === false) return false
    if (Array.isArray(v)) return v.length === 0
    return false
  }

  function validate(): boolean {
    validated.value = true
    const v = value.value
    if (v === null || isEmptyFn(v)) {
      valid.value = !required.value
    } else {
      valid.value = validator.value.validate(v)
    }
    return valid.value
  }

  function setValue(v: unknown): unknown {
    value.value = v
    validate()
    return value.value
  }

  function clearValue(): void {
    value.value = null
    validated.value = false
  }

  function invalidate(): void {
    validated.value = true
    valid.value = false
  }

  return {
    value,
    validated,
    valid,
    validator,
    validate,
    setValue,
    clearValue,
    invalidate,
    isEmpty: isEmptyFn,
  }
}