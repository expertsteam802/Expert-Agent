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

export const brandMark = [
  "           ",
  "█████  ███ ",
  "█     █   █",
  "████  █████",
  "█     █   █",
  "█████ █   █",
]

// Keep the previous export name for any downstream TUI imports, but render
// the Expert Agent mark instead of the upstream Go mark.
export const go = {
  left: brandMark,
  right: brandMark,
}
