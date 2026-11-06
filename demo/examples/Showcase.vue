<script setup lang="ts">
import { ref } from 'vue'
import {
  DpForm,
  DpFieldset,
  DpTextInput,
  DpEmailInput,
  DpNumberInput,
  DpBooleanInput,
  DpSingleInput,
  DpMultipleInput,
  DpCountryInput,
  DpTextarea,
  DpAddress,
  DpRangeInput,
} from '../../src'

const form = ref()
const values = ref<string | null>(null)

const name = ref('')
const email = ref('')
const age = ref<number | null>(null)
const rating = ref<number | null>(3)
const newsletter = ref(false)
const lang = ref('en')
const interests = ref<string[]>([])
const country = ref('de')
const comment = ref('')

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
    <h2>Showcase</h2>
    <p>A combined example exercising most components together.</p>
    <DpForm ref="form" name="demo" method="post" submit-label="Send" @submit.prevent="submit">
      <DpFieldset name="personal" label="Personal">
        <DpTextInput v-model="name" name="name" label="Name" placeholder="Your name" required />
        <DpEmailInput v-model="email" name="email" label="Email" required />
        <DpNumberInput v-model="age" name="age" label="Age" :min="0" :max="120" />
        <DpRangeInput v-model="rating" name="rating" label="Rating" :min="1" :max="5" :step="1" />
        <DpBooleanInput v-model="newsletter" name="newsletter" label="Subscribe to newsletter" />
      </DpFieldset>

      <DpFieldset name="prefs" label="Preferences">
        <DpSingleInput v-model="lang" name="lang" label="Language" :list="{ en: 'English', de: 'German', fr: 'French' }" />
        <DpMultipleInput v-model="interests" name="interests" label="Interests" :list="{ web: 'Web', mobile: 'Mobile', design: 'Design' }" />
      </DpFieldset>

      <DpCountryInput v-model="country" name="country" label="Country" :priority-countries="['de', 'at', 'ch']" />
      <DpTextarea v-model="comment" name="comment" label="Comment" :rows="4" />
      <DpAddress name="address" label="Address" :required="false" />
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