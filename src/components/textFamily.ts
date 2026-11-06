import { computed, defineComponent, h, useAttrs } from 'vue'
import DpTextInput from './DpTextInput.vue'

interface TextInputConfig {
  name: string
  type: string
  defaultError: string
  defaultPlaceholder?: string
  defaultValidator?: string | RegExp
}

/**
 * Creates a thin wrapper component around DpTextInput that fixes the `type`,
 * default placeholder and default error message (or validator) while
 * forwarding all other props/attrs and re-emitting v-model.
 */
export function createTextInput(cfg: TextInputConfig) {
  const {
    name,
    type,
    defaultError,
    defaultPlaceholder,
    defaultValidator,
  } = cfg
  return defineComponent({
    name,
    props: {
      name: { type: String, required: true },
      formName: { type: String, default: '' },
    },
    emits: ['update:modelValue', 'input'],
    setup(props, { emit, attrs }) {
      const useA = useAttrs()
      const forwarded = computed(() => ({
        ...useA,
        name: props.name,
        formName: props.formName,
        type,
        ...(defaultPlaceholder ? { placeholder: useA.placeholder ?? defaultPlaceholder } : {}),
        ...(defaultValidator ? { validator: useA.validator ?? defaultValidator } : {}),
        errorMessage: useA.errorMessage ?? defaultError,
      }))
      return () =>
        h(
          DpTextInput,
          {
            ...forwarded.value,
            'onUpdate:modelValue': (v: string) => emit('update:modelValue', v),
            onInput: (v: string) => emit('input', v),
          } as any,
        )
    },
  })
}

// --- plain text-like inputs (no value parsing in PHP) ---
export const DpEmailInput = createTextInput({
  name: 'DpEmailInput',
  type: 'email',
  defaultError: 'Please enter a valid email address',
})
export const DpUrlInput = createTextInput({
  name: 'DpUrlInput',
  type: 'url',
  defaultError: 'Please enter a valid URL',
})
export const DpTelInput = createTextInput({
  name: 'DpTelInput',
  type: 'tel',
  defaultError: 'Please enter a valid telephone number',
})
export const DpSearchInput = createTextInput({
  name: 'DpSearchInput',
  type: 'search',
  defaultError: 'Please enter valid data',
})
export const DpPasswordInput = createTextInput({
  name: 'DpPasswordInput',
  type: 'password',
  defaultError: 'Please enter valid data',
})
export const DpColorInput = createTextInput({
  name: 'DpColorInput',
  type: 'color',
  defaultError: 'Please enter valid data',
})
export const DpDateInput = createTextInput({
  name: 'DpDateInput',
  type: 'date',
  defaultError: 'Please enter a valid date',
  defaultPlaceholder: 'YYYY-MM-DD',
  defaultValidator: '/\\d{4}-\\d{2}-\\d{2}/',
})
export const DpTimeInput = createTextInput({
  name: 'DpTimeInput',
  type: 'time',
  defaultError: 'Please enter a valid time',
})
export const DpMonthInput = createTextInput({
  name: 'DpMonthInput',
  type: 'month',
  defaultError: 'Please enter a valid month',
})
export const DpWeekInput = createTextInput({
  name: 'DpWeekInput',
  type: 'week',
  defaultError: 'Please enter a valid week',
})
export const DpDatetimeLocalInput = createTextInput({
  name: 'DpDatetimeLocalInput',
  type: 'datetime-local',
  defaultError: 'Please enter a valid date',
})