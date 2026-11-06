import { inject, provide, type InjectionKey, ref, type Ref } from 'vue'

/**
 * Shared context for a form (mirrors the `HtmlForm` PHP form container).
 *
 * The `DpForm` root component provides this context so that nested inputs,
 * fieldsets and steps can:
 *  - resolve the `{formName}-{name}` id prefix used in rendered markup
 *  - register themselves for form-level validation and value collection
 */
export interface DpFieldRegistration {
  name: string
  validate(): boolean
  getValue(): unknown
  getLabel(): string
  setValue(v: unknown): void
  isDisabled(): boolean
}

export interface DpFormContext {
  formName: string
  register(field: DpFieldRegistration): void
  unregister(name: string): void
  getFields(): DpFieldRegistration[]
  validate(): boolean
  getValues(): Record<string, unknown>
  getValuesWithLabel(): Record<string, { value: unknown; label: string }>
  valid: Ref<boolean>
}

const DpFormKey: InjectionKey<DpFormContext> = Symbol('depage-forms-vue/form')

export function provideDpForm(context: DpFormContext): void {
  provide(DpFormKey, context)
}

export function useDpForm(): DpFormContext | undefined {
  return inject(DpFormKey, undefined)
}

/**
 * Creates an empty form context (used by DpForm when building the provider).
 */
export function createDpFormContext(formName: string): DpFormContext {
  const fields: DpFieldRegistration[] = []
  const valid = ref(true)

  const context: DpFormContext = {
    formName,
    register(field) {
      fields.push(field)
    },
    unregister(name) {
      const idx = fields.findIndex((f) => f.name === name)
      if (idx >= 0) fields.splice(idx, 1)
    },
    getFields() {
      return fields
    },
    validate() {
      let result = true
      for (const field of fields) {
        const ok = field.validate()
        result = result && ok
      }
      valid.value = result
      return result
    },
    getValues() {
      const values: Record<string, unknown> = {}
      for (const field of fields) {
        if (field.isDisabled()) continue
        values[field.name] = field.getValue()
      }
      return values
    },
    getValuesWithLabel() {
      const values: Record<string, { value: unknown; label: string }> = {}
      for (const field of fields) {
        if (field.isDisabled()) continue
        values[field.name] = {
          value: field.getValue(),
          label: field.getLabel(),
        }
      }
      return values
    },
    valid,
  }

  return context
}