<script setup lang="ts">
import { ref } from 'vue'
import { DpForm, DpTextInput, DpEmailInput } from '../../src'

const username = ref('')
const email = ref('')
const form = ref()
const values = ref<string | null>(null)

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
    <h2>Simple form</h2>
    <p>Text and email inputs from <code>examples/simple.php</code>.</p>
    <DpForm ref="form" name="simpleForm" method="post" submit-label="Submit" @submit.prevent="submit">
      <DpTextInput v-model="username" name="username" label="User name" required />
      <DpEmailInput v-model="email" name="email" label="Email address" />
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