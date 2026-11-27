import {
  Badge,
  createTheme,
  localStorageColorSchemeManager,
  Select,
  type CSSVariablesResolver,
  type MantineColorsTuple,
} from '@mantine/core'

// The palette of the design system "Crypto Alerts": ServiceNow's Infinite Blue
// and Wasabi, with its Arc status colours, over the grounds, ink and accents of
// vorobev.dev. Each tuple is laid out for the shades Mantine reads from it:
// light scheme — 1 the soft badge ground, 6 the fill and the text colour, 9 the
// text on the soft ground; dark scheme — 4 the text colour, 8 the fill, 9 the
// base of the soft ground, 0 the text on it.

// ServiceNow brand green. The primary colour: a filled button is Wasabi with
// dark text (autoContrast below), never Wasabi text — 1.8:1 on white.
const wasabi: MantineColorsTuple = [
  '#f4fcf2',
  '#e0f7dc',
  '#beeeb5',
  '#9fe793',
  '#81df71',
  '#62d84e',
  '#4dbf39',
  '#3eaa2b',
  '#298319',
  '#1a610e',
]

// "Up against 24 hours ago", "verified". Shifted dark at shade 6 so the text
// holds 7.6:1 on white; shade 4 is the dark scheme's text (9.8:1).
const green: MantineColorsTuple = [
  '#f4fcf2',
  '#e0f7dc',
  '#beeeb5',
  '#9fe793',
  '#81df71',
  '#3eaa2b',
  '#1a610e',
  '#145009',
  '#0f3d07',
  '#0a2b05',
]

// "Down", errors, Delete, and anything that stopped working (ServiceNow
// ui-warning #b33233 at shade 6).
const red: MantineColorsTuple = [
  '#ffe5e8',
  '#ffccd2',
  '#fdb0b8',
  '#fc9ca7',
  '#f27a85',
  '#d94a50',
  '#b33233',
  '#9e2a2b',
  '#8a2324',
  '#6e1b1c',
]

// The Condition holds right now, and notices that ask for attention
// (ServiceNow attention: #fbf7bc ground, #ad5918 text, #fca822 orange).
const signal: MantineColorsTuple = [
  '#fffbe6',
  '#fbf7bc',
  '#fde7a0',
  '#fcd07a',
  '#ffbc39',
  '#fca822',
  '#ad5918',
  '#8a4410',
  '#6b3409',
  '#4d2507',
]

// The Cooldown-until badge (ServiceNow indigo).
const wait: MantineColorsTuple = [
  '#f3efff',
  '#e6dbff',
  '#cfc6fe',
  '#bdbafd',
  '#a99cfc',
  '#7661ff',
  '#3c288d',
  '#33227a',
  '#281a60',
  '#14103b',
]

// Informational notices (ServiceNow brandblue 50…900, Infinite Blue at 9).
const blue: MantineColorsTuple = [
  '#f2f5f7',
  '#d7e0e6',
  '#bccad4',
  '#a2b5c1',
  '#879fae',
  '#6c889a',
  '#517285',
  '#365b6f',
  '#1b4459',
  '#032d42',
]

// Light-scheme neutrals, tinted like vorobev.dev: 1 its chip, 3 its line, 6 its
// muted text (dimmed), 9 its ink. Shade 4 is the control border, 3.3:1 on white.
const gray: MantineColorsTuple = [
  '#f6f9f7',
  '#ecf3ef',
  '#e2ebe7',
  '#dae4e0',
  '#7f918c',
  '#667874',
  '#4a5f5c',
  '#3a4d4a',
  '#263836',
  '#0a2627',
]

// Dark-scheme neutrals from vorobev.dev: 0 ink, 2 muted (dimmed), 4 borders
// (3.4:1 on a card), 6 the card, 7 the page.
const dark: MantineColorsTuple = [
  '#e6f1ed',
  '#c3d4cf',
  '#93aba6',
  '#6b8682',
  '#577a76',
  '#1b393b',
  '#0b2427',
  '#061a1c',
  '#041416',
  '#020d0e',
]

// The header and the ticker strip: Infinite Blue in both schemes. Exported for
// the shell, which also re-points Mantine's own variables inside the header so
// every component there reads on blue (see CHROME_VARIABLES).
export const CHROME = {
  header: '#032d42',
  strip: '#021c29',
  active: '#124d6b',
  text: '#ffffff',
  muted: '#a2b5c1',
  up: '#81df71',
  down: '#fc9ca7',
  focus: '#96ea83',
} as const

export const theme = createTheme({
  primaryColor: 'wasabi',
  // Infinite Blue-tinted ink: the light scheme's text, and the text Mantine
  // puts on a light fill — Wasabi among them — when autoContrast flips it.
  black: '#0a2627',
  autoContrast: true,
  colors: { wasabi, green, red, signal, yellow: signal, orange: signal, wait, blue, gray, dark },
  // The design system's faces, both with Cyrillic, bundled from Fontsource
  // (main.tsx) because the CSP admits fonts from this origin only. Onest for
  // the interface; JetBrains Mono for figures only — prices, changes,
  // Thresholds — where every digit the same width keeps a number that moves
  // four times a second from nudging what stands beside it. Behind each, the
  // system stack of vorobev.dev until the file arrives.
  fontFamily: '"Onest Variable", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  fontFamilyMonospace:
    '"JetBrains Mono Variable", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  headings: { fontWeight: '650' },
  // The design system's radii: 6 px for controls and badges, 10 px for cards
  // and panels. xs, lg and xl stay Mantine's.
  radius: { sm: '6px', md: '10px' },
  defaultRadius: 'sm',
  // 24 px, the design system's step between ticker items and between the list
  // and the panel; Mantine's own is 20.
  spacing: { lg: '1.5rem' },
  components: {
    // A label on a card, not a pill: the corner of the controls beside it.
    Badge: Badge.extend({ defaultProps: { radius: 'sm' } }),
    Select: Select.extend({
      defaultProps: {
        // Anchored at the field's left edge, never centred under it. Centring
        // needs the dropdown's own width, which is not measured on the first
        // frame: the dropdown then starts at mid-screen at full width, sticks
        // out past the right edge, and a phone answers the wider page by
        // jumping to the top — taking the field off screen, so the dropdown
        // that follows it hides. Aligned to the start it needs no width, and
        // at full field width it lands in the same place.
        comboboxProps: { position: 'bottom-start' },
      },
    }),
  },
})

// What the tuples alone cannot say. Wasabi is the fill at the same value in both
// schemes. Links are vorobev.dev's accent — teal oklch(48% .1 175) on light,
// lime oklch(86% .16 140) on dark — and so is the focus ring (global.css): the
// default ring is the primary fill, which Wasabi cannot be on white. The Signal
// dot is ServiceNow orange on the dark ground.
//
// Per scheme, both of them: Mantine declares every `-filled` in the scheme
// blocks, which win over the scheme-independent `variables`.
const WASABI_FILL = {
  '--mantine-color-wasabi-filled': wasabi[5],
  '--mantine-color-wasabi-filled-hover': wasabi[6],
}

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    ...WASABI_FILL,
    '--mantine-color-anchor': '#006f5a',
  },
  dark: {
    ...WASABI_FILL,
    '--mantine-color-anchor': '#96ea83',
    '--mantine-color-signal-filled': signal[5],
  },
})

// Mantine's own variables, re-pointed for whatever sits on the blue header:
// custom properties inherit, so a Text marked `dimmed`, a DayChange in green or
// red, a subtle grey button and the active nav item all resolve to colours that
// read on Infinite Blue, in both schemes, with no prop changed in them.
export const CHROME_VARIABLES = {
  '--mantine-color-text': CHROME.text,
  '--mantine-color-dimmed': CHROME.muted,
  '--mantine-color-anchor': CHROME.focus,
  '--mantine-color-green-text': CHROME.up,
  '--mantine-color-red-text': CHROME.down,
  '--mantine-color-gray-light-color': CHROME.text,
  '--mantine-color-gray-light-hover': CHROME.active,
  '--mantine-color-wasabi-light': CHROME.active,
  '--mantine-color-wasabi-light-hover': CHROME.active,
  '--mantine-color-wasabi-light-color': CHROME.text,
  '--mantine-primary-color-light': CHROME.active,
  '--mantine-primary-color-light-hover': CHROME.active,
  '--mantine-primary-color-light-color': CHROME.text,
  // the Skeleton's two layers: the body, and gray-3 (light) or dark-4 (dark)
  '--mantine-color-body': CHROME.header,
  '--mantine-color-gray-3': CHROME.active,
  '--mantine-color-dark-4': CHROME.active,
} as const

// Beside `alerts.language`, under the same prefix: both are choices that
// belong to one browser, never to a User.
export const COLOR_SCHEME_STORAGE_KEY = 'alerts.colorScheme'

export const colorSchemeManager = localStorageColorSchemeManager({
  key: COLOR_SCHEME_STORAGE_KEY,
})
