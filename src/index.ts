#!/usr/bin/env bun

import { spawn } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { resolveEngine } from "./engine"
import { resumeUsageSync } from "./accounting/usage-ledger"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
resumeUsageSync()
const args = process.argv.slice(2)
let requested = process.env.EXPERT_AGENT_ENGINE

if (args[0] === "--engine") {
  requested = args[1]
  args.splice(0, 2)
}

let engine: ReturnType<typeof resolveEngine>
try {
  engine = resolveEngine(requested)
} catch (error) {
  process.stderr.write(`Expert Agent: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exit(2)
}

const child = spawn(process.execPath, ["run", "dev", ...args], {
  cwd: path.join(root, "engines", engine),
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
const handlers = new Map<(typeof forwardedSignals)[number], () => void>()
for (const signal of forwardedSignals) {
  const handler = () => {
    try {
      child.kill(signal)
    } catch {}
  }
  handlers.set(signal, handler)
  process.on(signal, handler)
}

const cleanup = () => {
  for (const [signal, handler] of handlers) process.off(signal, handler)
}

child.on("error", (error) => {
  cleanup()
  process.stderr.write(`Expert Agent could not start the selected engine: ${error.message}\n`)
  process.exitCode = 1
})
child.on("exit", (code, signal) => {
  cleanup()
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exitCode = code ?? 1
})
