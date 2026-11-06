<script setup lang="ts">
import { computed, ref } from 'vue'
import DpFieldset from './DpFieldset.vue'
import DpTextInput from './DpTextInput.vue'
import DpCountryInput from './DpCountryInput.vue'
import DpStateInput from './DpStateInput.vue'

export interface DpAddressProps {
  name: string
  formName?: string
  label?: string
  prefix?: string
  props?: string[]
  required?: boolean
  priorityCountries?: string[]
  labelAddress1?: string
  labelAddress2?: string
  labelCity?: string
  labelState?: string
  labelZip?: string
  labelCountry?: string
  placeholder?: string
}

const props = withDefaults(defineProps<DpAddressProps>(), {
  formName: '',
  label: undefined,
  prefix: '',
  props: () => ['Address1', 'Address2', 'Zip', 'City', 'Country', 'State'],
  required: false,
  priorityCountries: () => [],
  labelAddress1: 'Address 1',
  labelAddress2: 'Address 2',
  labelCity: 'City',
  labelState: 'State',
  labelZip: 'Zip',
  labelCountry: 'Country',
  placeholder: 'Please enter your address',
})

const cleanPrefix = computed(() => (props.prefix ? props.prefix.replace(/_+$/, '') + '_' : ''))

// maxlength map from PHP address props
const propMaxLength: Record<string, number> = {
  Address1: 255,
  Address2: 255,
  Zip: 45,
  City: 255,
  VatId: 60,
}

const labelFor = (prop: string): string => {
  switch (prop) {
    case 'Address1': return props.labelAddress1
    case 'Address2': return props.labelAddress2
    case 'City': return props.labelCity
    case 'State': return props.labelState
    case 'Zip': return props.labelZip
    case 'Country': return props.labelCountry
    default: return prop
  }
}

const fields = computed(() =>
  props.props.map((prop, index) => ({
    prop,
    key: `${cleanPrefix.value}${prop.toLowerCase()}`,
    index,
  })),
)
</script>

<template>
  <DpFieldset :name="name" :form-name="formName" :label="label" class="address">
    <template v-for="f in fields" :key="f.key">
      <DpCountryInput
        v-if="f.prop === 'Country'"
        :name="f.key"
        :form-name="formName"
        :label="labelFor(f.prop)"
        :required="required"
        :priority-countries="priorityCountries"
      />
      <DpStateInput
        v-else-if="f.prop === 'State'"
        :name="f.key"
        :form-name="formName"
        :label="labelFor(f.prop)"
      />
      <DpTextInput
        v-else
        :name="f.key"
        :form-name="formName"
        :label="labelFor(f.prop)"
        :maxlength="propMaxLength[f.prop]"
        :required="required && f.prop !== 'Address2'"
      />
    </template>
  </DpFieldset>
</template>