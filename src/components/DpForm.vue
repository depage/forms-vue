<script setup lang="ts">
import { computed, watch } from 'vue'
import {
  createDpFormContext,
  provideDpForm,
} from '../composables/useDpFormContext'

export interface DpFormProps {
  name: string
  method?: string
  action?: string
  enctype?: string
  class?: string
  submitLabel?: string
  backLabel?: string
  cancelLabel?: string
  disabled?: boolean
  /** Current step (only used together with step navigation). */
  currentStep?: number
  /** Render only the current step (server step navigation). */
  stepNavigation?: boolean
  /** Server-side errors by field name. */
  serverErrors?: Record<string, string>
}

const props = withDefaults(defineProps<DpFormProps>(), {
  method: 'post',
  action: '',
  enctype: 'multipart/form-data',
  class: '',
  submitLabel: 'submit',
  backLabel: '',
  cancelLabel: '',
  disabled: false,
  currentStep: 0,
  stepNavigation: false,
  serverErrors: () => ({}),
})

const formContext = createDpFormContext(props.name, {
  currentStep: props.currentStep,
  stepNavigation: props.stepNavigation,
  serverErrors: props.serverErrors,
})
provideDpForm(formContext)

// synchronously (before rendering) so that steps switch in the same tick
watch(() => props.currentStep, (step) => { formContext.currentStep.value = step }, { flush: "sync" })
watch(() => props.serverErrors, (errors) => { formContext.setServerErrors(errors ?? {}) }, { flush: 'sync' })

function validate(): boolean {
  return formContext.validate()
}
function getValues(): Record<string, unknown> {
  return formContext.getValues()
}
function getValuesWithLabel(): Record<string, { value: unknown; label: string }> {
  return formContext.getValuesWithLabel()
}
function getSteps() {
  return formContext.getSteps()
}
function goToStep(index: number) {
  formContext.goToStep(index)
}

const formClass = computed(() => 'depage-form ' + props.class)

const dataAttrs = computed<Record<string, string | boolean>>(() => ({
  'data-jsvalidation': 'blur',
  'data-jsautosave': 'false',
}))

// The raw (unwrapped) context: `provide()` unwraps the refs it contains, so
// consumers that need the refs themselves (e.g. DpServerForm) use this.
defineExpose({ validate, getValues, getValuesWithLabel, getSteps, goToStep, context: formContext })
</script>

<template>
  <form
    :id="name"
    :name="name"
    :class="formClass"
    :method="method"
    :action="action"
    v-bind="dataAttrs"
    :enctype="enctype"
  >
    <slot />
    <p v-if="submitLabel" :id="`${name}-submit`" class="submit">
      <input type="submit" name="formSubmit" :value="submitLabel" :disabled="disabled || undefined" />
    </p>
    <p v-if="cancelLabel" :id="`${name}-cancel`" class="cancel">
      <input type="submit" name="formSubmit" :value="cancelLabel" :disabled="disabled || undefined" />
    </p>
    <p v-if="backLabel" :id="`${name}-back`" class="back">
      <input type="submit" name="formSubmit" :value="backLabel" :disabled="disabled || undefined" />
    </p>
  </form>
</template>
