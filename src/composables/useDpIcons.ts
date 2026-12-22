import { inject, provide, type InjectionKey, type Component } from 'vue'

/**
 * The icon registry a host application provides, so the choice inputs can
 * render icons by name without the library knowing anything about the
 * host's icon set.
 *
 * The library renders `icons` prop entries (option key → icon name) by
 * looking the name up in this registry; an unknown name — or no registry
 * at all — renders nothing. The host provides the registry once at the
 * app root (`app.provide(DpIconsKey, …)` or `provideDpIcons()` in setup),
 * mapping names to vue components; the components are rendered inline, so
 * they take their color from the css `color` property (currentColor).
 */
export type DpIconRegistry = Record<string, Component>

const DpIconsKey: InjectionKey<DpIconRegistry> = Symbol('depage-forms-vue/icons')

/**
 * Provides the icon registry to the component tree (setup context).
 *
 * At the app root — outside setup — use `app.provide(DpIconsKey, …)`
 * with the exported key instead.
 */
export function provideDpIcons(icons: DpIconRegistry): void {
  provide(DpIconsKey, icons)
}

/**
 * The icon registry provided above, or `undefined` when the host provides
 * none (the choice inputs then render no icons).
 */
export function useDpIcons(): DpIconRegistry | undefined {
  return inject(DpIconsKey, undefined)
}

export { DpIconsKey }