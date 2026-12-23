import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { getUsageSummary, recordUsageEvent, settleProjectUsage, syncPendingUsage } from "../engines/opencode/packages/core/src/session/usage-ledger"
import { recordUsageEvent as recordKiloUsageEvent } from "../engines/kilo/packages/core/src/session/usage-ledger"

let directory = ""
const original = {
  projectId: process.env.EXPERT_AGENT_PROJECT_ID,
  sessionId: process.env.EXPERT_AGENT_SESSION_ID,
  ledgerDir: process.env.EXPERT_AGENT_LEDGER_DIR,
  apiUrl: process.env.EXPERT_AGENT_USAGE_API_BASE_URL,
  token: process.env.EXPERT_AGENT_ACCESS_TOKEN,
}

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "expert-agent-ledger-"))
  process.env.EXPERT_AGENT_PROJECT_ID = "project-test"
  process.env.EXPERT_AGENT_SESSION_ID = "session-test"
  process.env.EXPERT_AGENT_LEDGER_DIR = directory
  delete process.env.EXPERT_AGENT_USAGE_API_BASE_URL
  delete process.env.EXPERT_AGENT_ACCESS_TOKEN
})

afterEach(async () => {
  await rm(directory, { recursive: true, force: true })
  for (const [key, value] of Object.entries({
    EXPERT_AGENT_PROJECT_ID: original.projectId,
    EXPERT_AGENT_SESSION_ID: original.sessionId,
    EXPERT_AGENT_LEDGER_DIR: original.ledgerDir,
    EXPERT_AGENT_USAGE_API_BASE_URL: original.apiUrl,
    EXPERT_AGENT_ACCESS_TOKEN: original.token,
  })) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
})

describe("Expert Agent local usage ledger", () => {
  test("durably records normalized usage without requiring a billing server", async () => {
    await recordUsageEvent({
      provider: "kilo-gateway",
      model: "free-model",
      tokens: { input: 120, output: 40, reasoning: 10, cacheRead: 8, cacheWrite: 2 },
    })

    const summary = await getUsageSummary()
    expect(summary.eventCount).toBe(1)
    expect(summary.pendingCount).toBe(1)
    expect(summary.tokens).toEqual({ input: 120, output: 40, reasoning: 10, cacheRead: 8, cacheWrite: 2 })
    expect(typeof summary.lastEventId).toBe("string")
    expect(summary.ledgerHash).toHaveLength(64)
  })

  test("OpenCode and Kilo write compatible events to the same project ledger", async () => {
    await recordUsageEvent({ provider: "openai", model: "model-a", tokens: { input: 10, output: 5 } })
    await recordKiloUsageEvent({ provider: "kilo-gateway", model: "free-model", tokens: { input: 7, output: 3 } })
    const summary = await getUsageSummary()
    expect(summary.eventCount).toBe(2)
    expect(summary.tokens.input).toBe(17)
    expect(summary.tokens.output).toBe(8)
  })

  test("aggregates usage across provider turns for the project", async () => {
    await recordUsageEvent({ provider: "openai", model: "model-a", tokens: { input: 10, output: 5 } })
    await recordUsageEvent({ provider: "anthropic", model: "model-b", tokens: { input: 20, output: 7 } })

    const summary = await getUsageSummary()
    expect(summary.eventCount).toBe(2)
    expect(summary.tokens.input).toBe(30)
    expect(summary.tokens.output).toBe(12)
  })


  test("uploads provisional batches and acknowledges them idempotently", async () => {
    process.env.EXPERT_AGENT_USAGE_API_BASE_URL = "https://expertsteam.test"
    process.env.EXPERT_AGENT_ACCESS_TOKEN = "session-token"
    const originalFetch = globalThis.fetch
    let requests = 0
    globalThis.fetch = (async () => {
      requests += 1
      return Response.json({ accepted: 1, provisional: true })
    }) as typeof fetch
    try {
      await recordUsageEvent({ provider: "kilo-gateway", model: "free-model", tokens: { input: 3, output: 2 } })
      await syncPendingUsage()
      const summary = await getUsageSummary()
      expect(requests).toBe(1)
      expect(summary.pendingCount).toBe(0)
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  test("refuses settlement without explicit confirmation", async () => {
    await expect(settleProjectUsage(false)).rejects.toThrow("explicit confirmation")
  })

  test("does not silently settle a corrupted ledger", async () => {
    await recordUsageEvent({ provider: "openai", model: "model-a", tokens: { input: 1, output: 1 } })
    await writeFile(path.join(directory, "ledger.jsonl"), "{bad-json}\n", "utf8")
    await expect(getUsageSummary()).rejects.toThrow("corrupt")
  })
})
