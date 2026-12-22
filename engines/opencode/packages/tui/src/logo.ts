export const logo = {
  left: [
    "                                     ",
    "█████  █   █  █████  █████  █████  █████",
    "█      █   █  █   █  █      █      █",
    "████   █████  █████  █████  █████  █████",
    "█      █   █  █      █          █      █",
    "█████  █   █  █      █████  █████  █████",
  ],
  right: [
    "                               ",
    "  ███   █████  ████  █████  █████",
    " █   █  █      █   █ █      █",
    " █████  ████   ████  ████   ████",
    " █   █  █      █  █  █      █",
    " █   █  █████  █   █ █████  █████",
  ],
}

// Compact 5×5 Expert Agent monogram. Keep this square so it remains legible
// in narrow terminal panes and scrollback banners.
export const brandMark = [
  "█████",
  "█    ",
  "████ ",
  "█    ",
  "█████",
]

// Keep the previous export name for any downstream TUI imports, but render
// the Expert Agent mark instead of the upstream Go mark.
export const go = {
  left: brandMark,
  right: brandMark,
}
