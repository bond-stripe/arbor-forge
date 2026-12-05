import { defineTheme } from "@astryxdesign/core/theme";
import { arborForgeTheme } from "../arbor-forge/arborForgeTheme";

// Green "canopy" bands (e.g. the home-page hero). Nest it inside the main
// Arbor Forge theme: <Theme theme={arborCanopyTheme} mode="light">.
// Deep Canopy (#527A4B) under light text is only 4.4:1, so the band uses it
// darkened to #46693F (5.5:1 with Alabaster Stone).
const CANOPY = "#46693F";
const ALABASTER_STONE = "#F1F2EE";
const WARM_MIST = "#E5E7E1";

export const CANOPY_TOKENS = {
  "--color-background-body": CANOPY,
  "--color-background-surface": CANOPY,
  "--color-background-card": CANOPY,
  "--color-background-muted": CANOPY,
  "--color-text-primary": ALABASTER_STONE,
  "--color-text-secondary": WARM_MIST,
  "--color-text-accent": ALABASTER_STONE,
  "--color-icon-primary": ALABASTER_STONE,
  "--color-icon-secondary": WARM_MIST,
  "--color-icon-accent": ALABASTER_STONE,
  "--color-border": WARM_MIST,
  "--color-border-emphasized": ALABASTER_STONE,
  "--focus-outline-color": ALABASTER_STONE,
} as const;

export const arborCanopyTheme = defineTheme({
  name: "arbor-canopy",
  extends: arborForgeTheme,
  tokens: CANOPY_TOKENS,
});
