import { inject, provide, type InjectionKey, ref, type Ref } from 'vue'

/**
 * Shared context for a form (mirrors the `HtmlForm` PHP form container).
 *
 * The `DpForm` root component provides this context so that nested inputs,
 * fieldsets and steps can:
 *  - resolve the `{formName}-{name}` id scheme used in rendered markup
 *  - register themselves for form-level validation and value collection
 *  - register steps (and the step navigation), so `DpStepNav` can render the
 *    current step like the PHP `Stepnav` element
 */
export interface DpFieldRegistration {
  name: string
  validate(): boolean
  /** Marks the field as touched, so its errors become visible. */
  touch?(): void
  getValue(): unknown
  getLabel(): string
  setValue(v: unknown): void
  isDisabled(): boolean
}

/** State of a step container (`DpStep`), as collected by the form context. */
export interface DpStepRegistration {
  name: string
  label: string
  index: number
  /** Only previously visited steps have a meaningful state (as in PHP). */
  valid(): boolean | null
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

  /** Registered steps in render order. */
  registerStep(step: DpStepRegistration): void
  unregisterStep(name: string): void
  getSteps(): DpStepRegistration[]
  /** Current step index — only steps up to this one are rendered. */
  currentStep: Ref<number>
  /** Re-runs the registered fields' validation, without marking them as touched. */
  validateSteps(): boolean
  /** Highest step index the user is allowed to navigate to. */
  firstInvalidStep(): number
  goToStep(index: number): void

  /** Controls whether DpStep renders only the current step. */
  stepNavigation: Ref<boolean>
  /** Server-provided pre-rendered step navigation (from the PHP document), if any. */
  serverSteps: Ref<ServerStepNav | null>

  /** Server-side errors by field name (deserialized `HtmlForm::toJson()`). */
  serverErrors: Ref<Record<string, string>>

  /** Optional navigation handler; when set, step navigation is delegated to it. */
  navigateToStep?: (index: number) => void | Promise<void>
}

/** Step state used by `DpStepNav` (mirrors `Elements\Stepnav`). */
export interface StepNavEntry {
  index: number
  name: string
  label: string
  url?: string
  valid: boolean | null
  current: boolean
  disabled: boolean
}

/** Step definitions of a server document (`HtmlForm::jsonSteps()`). */
export interface ServerStepNav {
  currentStep: number
  firstInvalidStep: number | null
  steps: Array<{ index: number; name: string; label: string; url: string; valid: boolean | null }>
}

const DpFormKey: InjectionKey<DpFormContext> = Symbol('depage-forms-vue/form')

export function provideDpForm(context: DpFormContext): void {
  provide(DpFormKey, context)
}

export function useDpForm(): DpFormContext | undefined {
  return inject(DpFormKey, undefined)
}

/**
 * The context as returned by `inject()`.
 *
 * `inject()` unwraps the refs of a provided object (the context is reactive),
 * so `currentStep` and `stepNavigation` are plain values there, while the
 * object returned by `DpForm`'s `defineExpose()` keeps the refs. Use the
 * accessors below to read either kind.
 */
type Unwrapped<T> = T extends Ref<infer U> ? U : T
export type InjectedDpFormContext = {
  [K in keyof DpFormContext]: Unwrapped<DpFormContext[K]>
}

/** Reads the current step from either the raw or the injected context. */
export function stepOf(context: DpFormContext | InjectedDpFormContext | undefined): number {
  if (!context) return 0
  const current = context.currentStep as unknown
  return typeof current === 'number' ? current : (current as Ref<number>).value
}

/** Returns whether step navigation is enabled (raw or injected context). */
export function hasStepNavigation(
  context: DpFormContext | InjectedDpFormContext | undefined,
): boolean {
  if (!context) return false
  const navigation = context.stepNavigation as unknown
  return typeof navigation === 'boolean' ? navigation : (navigation as Ref<boolean>).value
}

export interface DpFormContextOptions {
  /** Start on a specific step (e.g. the step of a server document). */
  currentStep?: number
  /** Render only the current step (set by DpServerForm). */
  stepNavigation?: boolean
  /** Server-side errors by field name. */
  serverErrors?: Record<string, string>
  /** Navigation handler for step navigation clicks. */
  navigateToStep?: (index: number) => void | Promise<void>
}

/**
 * Creates an empty form context (used by DpForm when building the provider).
 */
export function createDpFormContext(
  formName: string,
  options: DpFormContextOptions = {},
): DpFormContext & {
  setServerSteps(steps: ServerStepNav | null): void
  setServerErrors(errors: Record<string, string>): void
} {
  const fields: DpFieldRegistration[] = []
  const steps: DpStepRegistration[] = []
  const valid = ref(true)
  const currentStep = ref(options.currentStep ?? 0)
  const stepNavigation = ref(options.stepNavigation ?? false)
  const serverSteps = ref<ServerStepNav | null>(null)
  const serverErrors = ref<Record<string, string>>(options.serverErrors ?? {})

  function firstInvalidStep(): number {
    // server order wins when the step state comes from PHP
    if (serverSteps.value && serverSteps.value.firstInvalidStep !== null) {
      return serverSteps.value.firstInvalidStep
    }
    for (const step of steps) {
      if (step.valid() === false) return step.index
    }
    return Math.max(steps.length - 1, 0)
  }

  const context: DpFormContext & {
    setServerSteps(steps: ServerStepNav | null): void
    setServerErrors(errors: Record<string, string>): void
  } = {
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
        // mark the field as touched, so its error message becomes visible
        field.touch?.()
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

    registerStep(step) {
      steps.push(step)
      // keep render order, even if steps get mounted out of order
      steps.sort((a, b) => a.index - b.index)
    },
    unregisterStep(name) {
      const idx = steps.findIndex((s) => s.name === name)
      if (idx >= 0) steps.splice(idx, 1)
    },
    getSteps() {
      return steps
    },
    currentStep,
    validateSteps() {
      let result = true
      for (const field of fields) {
        const ok = field.validate()
        result = result && ok
      }
      return result
    },

    firstInvalidStep,
    goToStep(index) {
      if (serverSteps.value) return
      currentStep.value = Math.max(0, Math.min(index, Math.max(steps.length - 1, 0)))
    },
    stepNavigation,
    serverSteps,
    serverErrors,
    navigateToStep: options.navigateToStep,

    setServerSteps(next) {
      serverSteps.value = next
      if (next) {
        currentStep.value = next.currentStep
      }
    },
    setServerErrors(errors) {
      serverErrors.value = errors
    },
  }

  return context
}
