// The only colours the classy look uses, by the name they already have in constants/theme.ts.
// make.mjs checks every value against that file and stops if one has drifted, so the pictures
// can never show a colour the app does not have.
globalThis.TOKENS = {
  // css variable: [theme.ts name, light, dark]
  paper: ['background', '#F5F2E8', '#0C120E'],
  card: ['surface', '#FFFFFF', '#141B16'],
  ink: ['onSurface', '#1A1F1B', '#ECEBE4'],
  grey: ['onSurfaceVariant', '#5A615B', '#B6BDB4'],
  line: ['outlineVariant', '#E6E1D3', '#2A322C'],
  sunken: ['surfaceSunken', '#ECE7DA', '#101712'],
  accent: ['primary', '#0E4D2A', '#7FD39F'],
  onAccent: ['onPrimary', '#FFFFFF', '#063019'],
  accentEdge: ['primaryEdge', '#083820', '#3FAF6E'],
  danger: ['error', '#B4231B', '#FF978E'],
};
// The profile button's disc is seat 1 (SEAT_COLORS[0] / SEAT_COLORS_ON_DARK[0]); it is not part of the palette.
globalThis.SEAT_ONE = ['#0F766E', '#2DD4BF'];
