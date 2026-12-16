import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Library build for the richtext subpath (@depage/forms-vue/richtext).
// Separate from the main vite.config.ts so that the main entry stays
// tiptap-free: hosts import this subpath where they need the richtext
// field (depage-cms does, async — the tiptap bundle then lands in the
// chunk of the first richtext field).
//
// ES only — the UMD bundle of the main entry serves the require()
// consumers; the subpath is for bundler hosts.
export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: 'src/richtext/index.ts',
      formats: ['es'],
      fileName: () => 'richtext.js',
    },
    rollupOptions: {
      // externalize the host copies — vue and tiptap must stay single
      // instances (the extension registries are per module graph)
      external: ['vue', 'linkifyjs', /^@tiptap\//],
      output: {
        exports: 'named',
      },
    },
    // no css: the markup classes (input-richtext, textarea,
    // depageEditorToolbar) are styled by depage-forms.css of the main
    // entry / the host application's stylesheet
    emptyOutDir: false,
  },
})
