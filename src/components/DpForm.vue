<script setup lang="ts">
import { computed } from 'vue'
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
})

const formContext = createDpFormContext(props.name)
provideDpForm(formContext)

function validate(): boolean {
  return formContext.validate()
}
function getValues(): Record<string, unknown> {
  return formContext.getValues()
}
function getValuesWithLabel(): Record<string, { value: unknown; label: string }> {
  return formContext.getValuesWithLabel()
}

const formClass = computed(() => 'depage-form ' + props.class)

const dataAttrs = computed<Record<string, string | boolean>>(() => ({
  'data-jsvalidation': 'blur',
  'data-jsautosave': 'false',
}))

defineExpose({ validate, getValues, getValuesWithLabel })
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