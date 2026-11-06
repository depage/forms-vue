import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'

// Library build for @depage/forms-vue
export default defineConfig({
  plugins: [
    vue(),
    dts({
      tsconfigPath: './tsconfig.json',
      include: ['src'],
      exclude: ['**/*.test.ts', '**/*.test.ts-*'],
      insertTypesEntry: true,
    }),
  ],
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'DepageFormsVue',
      formats: ['es', 'umd'],
      cssFileName: '@depage-forms-vue',
      fileName: (format) =>
        `@depage-forms-vue.${format === 'es' ? 'js' : 'umd.cjs'}`,
    },
    rollupOptions: {
      // externalize Vue so consumers bundle their own
      external: ['vue'],
      output: {
        exports: 'named',
        globals: {
          vue: 'Vue',
        },
      },
    },
  },
})