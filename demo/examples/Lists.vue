<script setup lang="ts">
import { ref } from 'vue'
import { DpForm, DpTextInput, DpSingleInput, DpMultipleInput } from '../../src'

const form = ref()
const values = ref<string | null>(null)

const multipleCheckbox = ref<string[]>([])
const multipleSelect = ref<string[]>([])
const multipleCombobox = ref<string[]>(['option one'])
const multipleComboboxMax = ref<string[]>([])
const singleRadio = ref('')
const singleSelect = ref('')
const singleCombobox = ref('')
const optgroupSingle = ref('')
const optgroupCombobox = ref('')
const datalistText = ref('')

const optgroupList = {
  'group one': {
    'option one': 'Label one',
    'option two': 'Label two',
    'option three': 'Label three',
  },
  'group two': {
    'option four': 'Label four',
    'option five': 'Label five',
  },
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
    <h2>Option lists</h2>
    <p>Single, multiple and datalists from <code>examples/lists.php</code>.</p>
    <DpForm ref="form" name="listsExampleForm" method="post" submit-label="Submit" @submit.prevent="submit">
      <DpMultipleInput
        v-model="multipleCheckbox"
        name="multipleCheckbox"
        label="Multiple-checkbox"
        required
        :list="{ 'option one': 'Label one', 'option two': 'Label two', 'option three': 'Label three' }"
      />
      <DpMultipleInput
        v-model="multipleSelect"
        name="multipleSelect"
        label="Multiple-select"
        skin="select"
        :list="['Label one', 'Label two', 'Label three']"
      />
      <DpMultipleInput
        v-model="multipleCombobox"
        name="multipleCombobox"
        label="Multiple-combobox"
        skin="combobox"
        :list="['Label one', 'Label two', 'Label three']"
      />
      <DpMultipleInput
        v-model="multipleComboboxMax"
        name="multipleComboboxMax"
        label="Multiple-combobox (max 2)"
        skin="combobox"
        :max-items="2"
        :list="['Label one', 'Label two', 'Label three', 'Label four']"
      />
      <DpSingleInput
        v-model="singleRadio"
        name="singleCheckbox"
        label="Single-radiobutton"
        required
        :list="{ 'option one': 'Label one', 'option two': 'Label two', 'option three': 'Label three' }"
      />
      <DpSingleInput
        v-model="singleSelect"
        name="singleSelect"
        label="Single-select"
        skin="select"
        :list="['Label one', 'Label two', 'Label three']"
      />
      <DpSingleInput
        v-model="singleCombobox"
        name="singleCombobox"
        label="Single-combobox"
        skin="combobox"
        :list="['Label one', 'Label two', 'Label three']"
      />
      <DpSingleInput
        v-model="optgroupSingle"
        name="optgroupSingle"
        label="Optgroup-single"
        skin="select"
        :list="optgroupList"
      />
      <DpSingleInput
        v-model="optgroupCombobox"
        name="optgroupCombobox"
        label="Optgroup-combobox"
        skin="combobox"
        :list="optgroupList"
      />
      <DpTextInput
        v-model="datalistText"
        name="datalistText"
        label="Text with datalist"
        :list="['option one', 'option two', 'option three']"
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