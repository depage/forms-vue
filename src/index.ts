import type { App } from 'vue'

// components
import DpForm from './components/DpForm.vue'
import DpFieldset from './components/DpFieldset.vue'
import DpStep from './components/DpStep.vue'
import DpTextInput from './components/DpTextInput.vue'
import DpTextarea from './components/DpTextarea.vue'
import DpBooleanInput from './components/DpBooleanInput.vue'
import DpSingleInput from './components/DpSingleInput.vue'
import DpMultipleInput from './components/DpMultipleInput.vue'
import DpHiddenInput from './components/DpHiddenInput.vue'
import DpNumberInput from './components/DpNumberInput.vue'
import DpRangeInput from './components/DpRangeInput.vue'
import DpCountryInput from './components/DpCountryInput.vue'
import DpStateInput from './components/DpStateInput.vue'
import DpAddress from './components/DpAddress.vue'
import DpStepNav from './components/DpStepNav.vue'
import DpServerForm from './server/DpServerForm.vue'
import DpServerElement from './server/DpServerElement.vue'
import {
  DpEmailInput,
  DpUrlInput,
  DpTelInput,
  DpSearchInput,
  DpPasswordInput,
  DpColorInput,
  DpDateInput,
  DpTimeInput,
  DpMonthInput,
  DpWeekInput,
  DpDatetimeLocalInput,
} from './components/textFamily'

// composables
export { useDpForm, provideDpForm, createDpFormContext } from './composables/useDpFormContext'
export type {
  DpFormContext,
  DpFieldRegistration,
  DpStepRegistration,
  StepNavEntry,
  ServerStepNav,
} from './composables/useDpFormContext'
export { useDpIcons, provideDpIcons, DpIconsKey } from './composables/useDpIcons'
export type { DpIconRegistry } from './composables/useDpIcons'

// server-side forms (HtmlForm::toJson() documents)
export {
  isServerSchema,
  collectServerErrors,
  findInput,
  withCsrfToken,
  withModelValue,
} from './server/schema'
export type {
  ServerFormSchema,
  ServerFormOptions,
  ServerElement,
  ServerInputElement,
  ServerContainerElement,
  ServerHtmlElement,
  ServerStepNavElement,
  ServerStep,
  ServerCsrf,
  ServerFormState,
} from './server/schema'
export { toProps as serverElementProps, toVueProp, UNSUPPORTED_ELEMENTS } from './server/props'
export { useDpInput } from './composables/useDpInput'
export { useDpField } from './composables/useDpField'

// validators
export { validatorFactory, validatorFromSpec } from './validators/validator'
export type { ValidatorSpec } from './validators/validator'
export type { Validator } from './validators/base'
export { RegEx } from './validators/regex'
export { Email } from './validators/email'
export { NumberValidator } from './validators/number'
export { Range } from './validators/range'
export { Url } from './validators/url'
export { Tel } from './validators/tel'
export { Closure } from './validators/closure'

// lists
export { countries, getCountries } from './lists/countries'
export { states, getStates } from './lists/states'

// helpers
export { htmlEscape, normalizeString, parseNumber, formatNumber } from './helpers/util'

import './styles/depage-forms.css'

export {
  DpForm,
  DpFieldset,
  DpStep,
  DpTextInput,
  DpTextarea,
  DpBooleanInput,
  DpSingleInput,
  DpMultipleInput,
  DpHiddenInput,
  DpNumberInput,
  DpRangeInput,
  DpCountryInput,
  DpStateInput,
  DpAddress,
  DpStepNav,
  DpServerForm,
  DpServerElement,
  DpEmailInput,
  DpUrlInput,
  DpTelInput,
  DpSearchInput,
  DpPasswordInput,
  DpColorInput,
  DpDateInput,
  DpTimeInput,
  DpMonthInput,
  DpWeekInput,
  DpDatetimeLocalInput,
}

const components = [
  DpForm,
  DpFieldset,
  DpStep,
  DpTextInput,
  DpTextarea,
  DpBooleanInput,
  DpSingleInput,
  DpMultipleInput,
  DpHiddenInput,
  DpNumberInput,
  DpRangeInput,
  DpCountryInput,
  DpStateInput,
  DpAddress,
  DpStepNav,
  DpServerForm,
  DpEmailInput,
  DpUrlInput,
  DpTelInput,
  DpSearchInput,
  DpPasswordInput,
  DpColorInput,
  DpDateInput,
  DpTimeInput,
  DpMonthInput,
  DpWeekInput,
  DpDatetimeLocalInput,
]

/**
 * Vue plugin. Usage:
 *   app.use(DepageFormsVue)
 */
export default {
  install(app: App) {
    for (const c of components) {
      app.component((c as any).name ?? c.__name, c)
    }
    return app
  },
}