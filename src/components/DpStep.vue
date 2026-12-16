<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { hasStepNavigation, stepOf, useDpForm } from '../composables/useDpFormContext'

/**
 * DpStep — groups elements into a form step (mirrors the PHP `Step` element).
 * Unlike a fieldset, a step does not render its own container element; it
 * only renders its children.
 *
 * Steps register themselves with the form context, so `DpStepNav` can show
 * their state. With `DpForm`'s `step-navigation` the component renders only
 * the current step, mirroring `HtmlForm::getCurrentElements()`.
 */
export interface DpStepProps {
  name?: string
  label?: string
  /** Step index within the form (registration order when omitted). */
  index?: number
  /** Render this step regardless of the current step. */
  active?: boolean
}

const props = withDefaults(defineProps<DpStepProps>(), {
  name: undefined,
  label: undefined,
  index: undefined,
  active: undefined,
})

const form = useDpForm()

/**
 * Step index. Without an explicit index the registration order is used; steps
 * mount in render order, so the first unregistered position is the right one.
 */
const stepIndex = computed(() => {
  if (props.index !== undefined) return props.index
  const registered = form?.getSteps() ?? []
  const taken = new Set(registered.map((step) => step.index))
  let index = 0
  while (taken.has(index)) index++
  return index
})

const isActive = computed(() => {
  if (props.active === false) return false
  if (props.active === true) return true
  if (!form || !hasStepNavigation(form)) return true
  return stepIndex.value === stepOf(form)
})

const stepName = computed(() => props.name ?? `step-${stepIndex.value}`)
const groupLabel = computed(() => props.label ?? stepName.value)

let registeredIndex: number | null = null

function register() {
  if (!form) return
  // keep the first index a step received, so registration order stays stable
  const index = props.index ?? registeredIndex ?? stepIndex.value
  registeredIndex = index
  form.registerStep({
    name: stepName.value,
    label: groupLabel.value,
    index,
    // a step is only "valid" once it has been left (as in Elements\Stepnav)
    valid: () => (index < stepOf(form) ? form.validateSteps() : null),
  })
}

onMounted(register)

watch([() => props.index, stepName, groupLabel], () => {
  form?.unregisterStep(stepName.value)
  registeredIndex = null
  register()
})

onBeforeUnmount(() => {
  form?.unregisterStep(stepName.value)
})
</script>

<template>
  <slot v-if="isActive" />
</template>
