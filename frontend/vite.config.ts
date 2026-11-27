import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Not "localhost": on Windows it may resolve to ::1 while the API is
    // published on IPv4 only.
    host: '127.0.0.1',
    // One origin in development too: the browser talks only to this server,
    // which forwards /api — and, with ws, the socket upgrade — to the API.
    // That is what lets the bundle carry relative paths and no base URL.
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', ws: true },
    },
  },
  test: {
    // The application is a browser one: the language switch is storage plus a
    // re-render, and the one clock listens for `visibilitychange`.
    environment: 'jsdom',
    // e2e/ is Playwright's, and its *.spec.ts match Vitest's default pattern:
    // left in, Vitest would run them under jsdom and fail on the first import.
    exclude: [...configDefaults.exclude, 'e2e/**'],
    // jsdom costs a few hundred milliseconds to create, and the default pool
    // creates it again for every file — over half of the run. vmThreads builds
    // it once per worker and still gives every file a fresh window and fresh
    // modules. Not `isolate: false`: that shares module state across files,
    // and the session, the price store and the socket client all keep theirs
    // in module scope. The price of a VM realm: an error made by Node itself
    // (fs, a native fetch) fails `instanceof Error` here, so a test that fails
    // only under this pool is worth suspecting of that first.
    pool: 'vmThreads',
    // The router imports every screen, so every router test loads Recharts.
    // Alone, the first test of such a file takes about 1.5 s; with seven of
    // them running in parallel it reached 5–8 s and crossed the default 5 s
    // at random. A hang is still caught — by `findBy`'s 3 s in setup.ts.
    testTimeout: 15_000,
    // Time is rendered in the reader's own zone, so the output depends on the
    // machine. `test.env` cannot pin it — a documented hole: TZ set there does
    // not reach the threads pool — so it is set on the main process, which
    // every pool inherits. `environment.test.ts` asserts that it took.
    globalSetup: ['./vitest.globalSetup.ts'],
    setupFiles: ['./src/testing/setup.ts'],
  },
  build: {
    // A font never becomes a data: URL, however small its subset: the CSP's
    // font-src is 'self' alone. Everything else keeps Vite's default limit.
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    rolldownOptions: {
      // One bundle: no chunk can go missing after a deploy, so the stale-chunk
      // problem is deleted rather than handled. A dynamic import() is inlined
      // too, not split. Consequence: a future "new version available" prompt
      // has to ride a response header — the socket's message union is closed.
      output: { codeSplitting: false },
    },
  },
})
