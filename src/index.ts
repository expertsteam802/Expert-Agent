#!/usr/bin/env bun

import { spawn } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"

type Engine = "opencode" | "kilo"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const aliases: Record<string, Engine> = {
  opencode: "opencode",
  open: "opencode",
  kilo: "kilo",
}

const args = process.argv.slice(2)
let requested = process.env.EXPERT_AGENT_ENGINE?.trim().toLowerCase() ?? "opencode"

if (args[0] === "--engine") {
  requested = (args[1] ?? "").trim().toLowerCase()
  args.splice(0, 2)
}

const engine = aliases[requested]
if (!engine) {
  process.stderr.write(
    `Expert Agent: unsupported engine "${requested}". Set EXPERT_AGENT_ENGINE to "opencode" or "kilo".\n`,
  )
  process.exit(2)
}

const engineRoot = path.join(root, "engines", engine)
const child = spawn(process.execPath, ["run", "dev", ...args], {
  cwd: engineRoot,
  env: {
    ...process.env,
    EXPERT_AGENT_ENGINE: engine,
    EXPERT_AGENT_BRAND: "Expert Agent",
    OPENCODE_CLI_NAME: "expert-agent",
  },
  stdio: "inherit",
  windowsHide: true,
})

const forwardedSignals = ["SIGINT", "SIGTERM", "SIGHUP"] as const
const forward = (signal: (typeof forwardedSignals)[number]) => {
  try {
    child.kill(signal)
  } catch {}
}
for (const signal of forwardedSignals) process.on(signal, () => forward(signal))

child.on("error", (error) => {
  process.stderr.write(`Expert Agent could not start the selected engine: ${error.message}\n`)
  process.exitCode = 1
})
child.on("exit", (code, signal) => {
  for (const forwardedSignal of forwardedSignals) process.removeAllListeners(forwardedSignal)
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exitCode = code ?? 1
})
