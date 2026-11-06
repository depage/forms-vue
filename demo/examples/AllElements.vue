<script setup lang="ts">
import { ref } from 'vue'
import {
  DpForm,
  DpFieldset,
  DpTextInput,
  DpEmailInput,
  DpNumberInput,
  DpPasswordInput,
  DpRangeInput,
  DpTelInput,
  DpUrlInput,
  DpTextarea,
  DpBooleanInput,
  DpSingleInput,
  DpMultipleInput,
} from '../../src'

const form = ref()
const values = ref<string | null>(null)

const boolean = ref(false)
const email = ref('')
const multipleCheckbox = ref<string[]>([])
const multipleSelect = ref<string[]>([])
const number = ref<number | null>(null)
const password = ref('')
const range = ref<number | null>(null)
const singleRadio = ref('')
const singleSelect = ref('')
const tel = ref('')
const text = ref('')
const textarea = ref('')
const url = ref('')
const text2 = ref('')

const list = {
  'option one': 'Label one',
  'option two': 'Label two',
  'option three': 'Label three',
}

function submit() {
  if (form.value?.validate()) {
    values.value = JSON.stringify(form.value.getValues(), null, 2)
  } else {
    values.value = null
    alert('Please fix the errors')
  }
}
</script>

<template>
  <div class="example">
    <h2>All elements</h2>
    <p>Every (implemented) input element, from <code>examples/elements.php</code>.</p>
    <DpForm ref="form" name="showcaseElements" method="post" submit-label="Submit" @submit.prevent="submit">
      <DpBooleanInput v-model="boolean" name="Boolean" label="Boolean" />
      <DpEmailInput v-model="email" name="Email" label="Email" />
      <DpMultipleInput v-model="multipleCheckbox" name="multipleCheckbox" label="Multiple-checkbox" :list="list" />
      <DpMultipleInput v-model="multipleSelect" name="multipleSelect" label="Multiple-select" skin="select" :list="list" />
      <DpNumberInput v-model="number" name="Number" label="Number" :min="0" :max="10" :step="2" />
      <DpPasswordInput v-model="password" name="Password" label="Password" />
      <DpRangeInput v-model="range" name="Range" label="Range" :min="0" :max="10" />
      <DpSingleInput v-model="singleRadio" name="singleRadio" label="Single-radio" :list="list" />
      <DpSingleInput v-model="singleSelect" name="SingleSelect" label="Single-select" skin="select" :list="list" />
      <DpTelInput v-model="tel" name="Tel" label="Tel" />
      <DpTextInput v-model="text" name="Text" label="Text" />
      <DpTextarea v-model="textarea" name="Textarea" label="Textarea" />
      <DpUrlInput v-model="url" name="URL" label="URL" />
      <DpFieldset name="Fieldset" label="Fieldset">
        <DpTextInput v-model="text2" name="Text2" label="Text" />
      </DpFieldset>
    </DpForm>
    <pre v-if="values" class="example-values">{{ values }}</pre>
  </div>
</template>

<style scoped>
.example-values {
  background: #f4f4f4;
  padding: 0.75em;
  border-radius: 4px;
  overflow: auto;
}
</style>