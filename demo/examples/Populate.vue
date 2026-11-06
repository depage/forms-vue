<script setup lang="ts">
import { ref } from 'vue'
import { DpForm, DpFieldset, DpTextInput, DpEmailInput } from '../../src'

const form = ref()
const values = ref<string | null>(null)

// pre-populated values (mirrors examples/populate.php)
const username = ref('depage')
const email = ref('mail@somedomain.org')
const fieldsetText = ref('It works!')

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
    <h2>Populated form</h2>
    <p>Pre-filled values from <code>examples/populate.php</code>.</p>
    <DpForm ref="form" name="populateForm" method="post" submit-label="Submit" @submit.prevent="submit">
      <DpTextInput v-model="username" name="username" label="User name" />
      <DpEmailInput v-model="email" name="email" label="Email address" />
      <DpFieldset name="fieldset" label="User name">
        <DpTextInput v-model="fieldsetText" name="fieldsetText" label="Text in fieldset" />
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