import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
// The faces theme.ts names. Variable, so one file per script covers every
// weight; split by unicode-range, so a page downloads only the scripts it shows.
import '@fontsource-variable/onest'
import '@fontsource-variable/jetbrains-mono'
import './global.css'

import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'

import { queryClient } from './api/client'
import { bootSession } from './api/session'
import { i18n } from './i18n'
import { startRealtime } from './realtime/socket'
import { createSessionRouter } from './router'
import { startTracing } from './telemetry/tracing'
import { colorSchemeManager, cssVariablesResolver, theme } from './theme'

// Before the first render, not from inside it: every page load starts with a
// refresh, and the Landing has no reason to be the one that triggers it. The
// signed-in guard awaits this same promise; nothing else waits for it.
// First of all, so an error thrown by anything below is already reported.
startTracing()
void bootSession()
// Beside it, for the same reason: the socket follows the session, not a
// screen, and opens once the boot finds one.
startRealtime()

const router = createSessionRouter()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <MantineProvider
          theme={theme}
          cssVariablesResolver={cssVariablesResolver}
          colorSchemeManager={colorSchemeManager}
          defaultColorScheme="auto"
        >
          <Notifications />
          <RouterProvider router={router} />
        </MantineProvider>
      </QueryClientProvider>
    </I18nextProvider>
  </StrictMode>,
)
