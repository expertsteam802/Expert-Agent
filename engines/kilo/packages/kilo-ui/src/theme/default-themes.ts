import type { DesktopTheme } from "@opencode-ai/ui/theme/types"
import { DEFAULT_THEMES as UPSTREAM_THEMES } from "@opencode-ai/ui/theme/default-themes"
import kiloJson from "./themes/kilo.json"
import kiloVscodeJson from "./themes/kilo-vscode.json"

// Re-export all upstream theme constants
export {
  oc2Theme,
  tokyonightTheme,
  draculaTheme,
  monokaiTheme,
  solarizedTheme,
  nordTheme,
  catppuccinTheme,
  ayuTheme,
  oneDarkProTheme,
  shadesOfPurpleTheme,
  nightowlTheme,
  vesperTheme,
  carbonfoxTheme,
  gruvboxTheme,
  auraTheme,
} from "@opencode-ai/ui/theme/default-themes"

export const expertAgentTheme = kiloJson as DesktopTheme
// Compatibility alias for existing internal imports; the visible theme is branded Expert Agent.
export const kiloTheme = expertAgentTheme
export const expertAgentClassicTheme = { ...kiloVscodeJson, name: "Expert Agent Classic", id: "expert-agent-classic" } as DesktopTheme
export const kiloVscodeTheme = expertAgentClassicTheme

export const KILO_THEMES: Record<string, DesktopTheme> = {
  "expert-agent": expertAgentTheme,
  "expert-agent-classic": expertAgentClassicTheme,
}

// Override DEFAULT_THEMES: Expert Agent theme first, then upstream
export const DEFAULT_THEMES: Record<string, DesktopTheme> = {
  ...KILO_THEMES,
  ...UPSTREAM_THEMES,
}
