<script setup lang="ts">
import { ref } from 'vue'
import { DpForm, DpFieldset, DpTextInput, DpEmailInput, DpBooleanInput, DpSingleInput } from '../../src'

const form = ref()
const values = ref<string | null>(null)

const firstName = ref('')
const lastName = ref('')
const userName = ref('')
const email = ref('')
const language = ref('')
const read = ref(false)
const accept = ref(false)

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
    <h2>Real life form</h2>
    <p>Personal information form from <code>examples/reallife.php</code>.</p>
    <DpForm ref="form" name="userInfoExample" method="post" submit-label="Send" @submit.prevent="submit">
      <DpFieldset name="dataFieldset" label="Personal Information">
        <DpTextInput v-model="firstName" name="firstName" label="First name" />
        <DpTextInput v-model="lastName" name="lastName" label="Last name" />
        <DpTextInput
          v-model="userName"
          name="userName"
          label="User name"
          required
          :validator="/^.{6,}$/"
          title="at least 6 characters"
        />
        <DpEmailInput v-model="email" name="email" label="Email address" required />
        <DpSingleInput
          v-model="language"
          name="language"
          label="Language"
          skin="select"
          :list="{ en: 'English', es: 'Spanish', fr: 'French', de: 'German' }"
        />
      </DpFieldset>

      <DpFieldset name="checkFieldset" label="Terms and Conditions">
        <DpBooleanInput v-model="read" name="read" label="I have read and understood the terms and conditions." required />
        <DpBooleanInput v-model="accept" name="accept" label="Accept terms and conditions." required />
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