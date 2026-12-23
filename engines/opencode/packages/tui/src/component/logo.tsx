import { TextAttributes } from "@opentui/core"
import { useTheme } from "../context/theme"

export function Logo() {
  const theme = useTheme()

  return (
    <box>
      <text fg={theme.text.base} attributes={TextAttributes.BOLD} selectable={false}>
        EXPERT AGENT
      </text>
    </box>
  )
}
