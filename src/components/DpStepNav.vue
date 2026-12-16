<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  stepOf,
  useDpForm,
  type StepNavEntry,
} from '../composables/useDpFormContext'

/**
 * DpStepNav — step navigation, mirrors the PHP `Stepnav` element.
 *
 * Renders the same markup as `Elements\Stepnav::__toString()`:
 *
 *   <ol class="stepnav">
 *     <li class="[current-step] step-N [valid|invalid]"><a [href]>…</a></li>
 *   </ol>
 *
 * The navigation state comes from the form context: from `DpStep`
 * registrations for hand-written forms, or from the
 * `HtmlForm::toJson()` document for server-side forms.
 */
export interface DpStepNavProps {
  /**
   * Navigation mode:
   *  - "local"  — switch the current step in the browser (DpForm)
   *  - "server" — delegate to the form's navigate handler (DpServerForm)
   */
  mode?: 'local' | 'server'
  /** Override the entries (e.g. a server document). */
  steps?: StepNavEntry[]
}

const props = withDefaults(defineProps<DpStepNavProps>(), {
  mode: 'local',
  steps: undefined,
})

const form = useDpForm()

/** Steps register on mount; re-render the navigation when they do. */
const stepTick = ref(0)

if (form) {
  const originalRegister = form.registerStep
  const originalUnregister = form.unregisterStep
  form.registerStep = (step) => {
    originalRegister(step)
    stepTick.value++
  }
  form.unregisterStep = (name) => {
    originalUnregister(name)
    stepTick.value++
  }
}

const entries = computed<StepNavEntry[]>(() => {
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  stepTick.value
  if (props.steps) return props.steps
  if (!form) return []

  const server = form.serverSteps.value
  if (server) {
    return server.steps.map((step) => ({
      index: step.index,
      name: step.name,
      label: step.label,
      url: step.url,
      valid: step.index < server.currentStep ? step.valid : null,
      current: step.index === server.currentStep,
      disabled: step.index === server.currentStep || step.index > (server.firstInvalidStep ?? step.index),
    }))
  }

  const current = stepOf(form)
  const firstInvalid = form.firstInvalidStep()

  return form.getSteps().map((step) => ({
    index: step.index,
    name: step.name,
    label: step.label,
    url: undefined,
    valid: step.index < current ? step.valid() : null,
    current: step.index === current,
    // only previously visited steps are clickable
    disabled: step.index > firstInvalid || step.index === current,
  }))
})

function className(step: StepNavEntry): (string | false)[] {
  return [
    step.current ? 'current-step' : false,
    `step-${step.index}`,
    step.valid === null ? false : step.valid ? 'valid' : 'invalid',
  ]
}

async function navigate(step: StepNavEntry, event: MouseEvent) {
  if (step.disabled) {
    // same as PHP: no link, no navigation
    event.preventDefault()
    return
  }

  if (props.mode === 'server' && form?.navigateToStep) {
    event.preventDefault()
    await form.navigateToStep(step.index)
    return
  }

  if (props.mode === 'local' && form) {
    // keep normal links working as a fallback for non-JS navigation
    event.preventDefault()
    form.goToStep(step.index)
  }
}
</script>

<template>
  <ol class="stepnav">
    <li v-for="step in entries" :key="step.name" :class="className(step)">
      <a :href="step.disabled ? undefined : step.url" @click="navigate(step, $event)">
        <strong v-if="step.current">{{ step.label }}</strong>
        <template v-else>{{ step.label }}</template>
      </a>
    </li>
  </ol>
</template>

<script lang="ts">
export default {
  name: 'DpStepNav',
  inheritAttrs: false,
}
</script>
