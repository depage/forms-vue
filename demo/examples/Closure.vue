<script setup lang="ts">
import { ref } from 'vue'
import { DpForm, DpTextInput } from '../../src'

const form = ref()
const values = ref<string | null>(null)

const closure = ref('')
const errorMessage = "Your input must include 'yes' or be '2'"

function closureValidator(value: unknown) {
  return String(value) === '2' || String(value).includes('yes')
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
    <h2>Closure validation</h2>
    <p>
      Custom validator function from <code>examples/closure.php</code>. The
      input must be <code>2</code> or contain <code>yes</code> to pass.
    </p>
    <DpForm ref="form" name="closureValidator" method="post" submit-label="Submit" @submit.prevent="submit">
      <DpTextInput
        v-model="closure"
        name="closure"
        label="closure validated"
        required
        :error-message="errorMessage"
        :validator="closureValidator"
      />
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