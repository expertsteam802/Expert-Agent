export type Engine = "opencode" | "kilo"

const aliases: Record<string, Engine> = {
  opencode: "opencode",
  open: "opencode",
  kilo: "kilo",
}

export function resolveEngine(value: string | undefined): Engine {
  const requested = value?.trim().toLowerCase() || "opencode"
  const engine = aliases[requested]
  if (!engine) throw new Error(`Unsupported engine "${requested}". Choose "opencode" or "kilo".`)
  return engine
}
