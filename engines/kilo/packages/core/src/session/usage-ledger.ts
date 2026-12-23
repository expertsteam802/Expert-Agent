import { createHash, randomUUID } from "node:crypto"
import { mkdir, open, readFile } from "node:fs/promises"
import path from "node:path"

export type UsageTokens = {
  input: number
  output: number
  reasoning?: number
  cacheRead?: number
  cacheWrite?: number
}

export type UsageEventInput = {
  projectId?: string
  sessionId?: string
  provider: string
  model: string
  tokens: UsageTokens
  providerReportedCostUsd?: number
  occurredAt?: string
}

type LedgerEvent = UsageEventInput & {
  type: "usage"
  eventId: string
  projectId: string
  sessionId: string
  occurredAt: string
}

type AckRecord = { type: "ack"; eventIds: string[]; acknowledgedAt: string }
type LedgerRecord = LedgerEvent | AckRecord

export type UsageSummary = {
  projectId: string
  sessionId: string
  eventCount: number
  pendingCount: number
  tokens: UsageTokens
  providerReportedCostUsd: number
  lastEventId?: string
  ledgerHash: string
}

const finite = (value: number | undefined) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : 0

const projectId = () => process.env.EXPERT_AGENT_PROJECT_ID?.trim()
const sessionId = () => process.env.EXPERT_AGENT_SESSION_ID?.trim() || process.env.EXPERT_AGENT_RUN_ID?.trim() || "local-session"

function ledgerPaths() {
  const root =
    process.env.EXPERT_AGENT_LEDGER_DIR?.trim() ||
    path.join(process.env.EXPERT_AGENT_PROJECT_DIR?.trim() || process.cwd(), ".expert-agent", "usage")
  return {
    directory: root,
    events: path.join(root, "ledger.jsonl"),
    acknowledgements: path.join(root, "acknowledged.jsonl"),
  }
}

async function appendDurably(file: string, value: unknown) {
  await mkdir(path.dirname(file), { recursive: true })
  const handle = await open(file, "a", 0o600)
  try {
    await handle.writeFile(JSON.stringify(value) + "\n", "utf8")
    await handle.sync()
  } finally {
    await handle.close()
  }
}

async function readRecords(file: string): Promise<LedgerRecord[]> {
  try {
    const content = await readFile(file, "utf8")
    const lines = content.split("\n").filter(Boolean)
    return lines.flatMap((line, index) => {
      try {
        return [JSON.parse(line) as LedgerRecord]
      } catch (error) {
        // Only a torn final append is recoverable. Corruption in the middle of the ledger
        // must stop settlement rather than silently dropping usage.
        if (index === lines.length - 1 && !content.endsWith("\n")) return []
        throw new Error(`Usage ledger is corrupt at record ${index + 1}: ${String(error)}`)
      }
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return []
    throw error
  }
}

async function pendingEvents() {
  const paths = ledgerPaths()
  const [events, acks] = await Promise.all([
    readRecords(paths.events),
    readRecords(paths.acknowledgements),
  ])
  const acknowledged = new Set(
    acks.filter((record): record is AckRecord => record.type === "ack").flatMap((record) => record.eventIds),
  )
  return events.filter((record): record is LedgerEvent => record.type === "usage" && !acknowledged.has(record.eventId))
}

let syncTimer: ReturnType<typeof setTimeout> | undefined
let syncInFlight: Promise<void> | undefined
let retryAttempt = 0

function scheduleSync(delay = 1500) {
  if (syncTimer || !process.env.EXPERT_AGENT_USAGE_API_BASE_URL || !process.env.EXPERT_AGENT_ACCESS_TOKEN) return
  syncTimer = setTimeout(() => {
    syncTimer = undefined
    void syncPendingUsage().catch(() => undefined)
  }, delay)
  syncTimer.unref?.()
}

export function resumeUsageSync(): void {
  scheduleSync(250)
}

// Also resume from the compiled engine entrypoints, which do not pass through src/index.ts.
resumeUsageSync()

export async function recordUsageEvent(input: UsageEventInput): Promise<void> {
  const resolvedProject = input.projectId || projectId()
  if (!resolvedProject) throw new Error("EXPERT_AGENT_PROJECT_ID is required; refusing to discard provider usage")
  const event: LedgerEvent = {
    ...input,
    type: "usage",
    eventId: randomUUID(),
    projectId: resolvedProject,
    sessionId: input.sessionId || sessionId(),
    provider: input.provider || "unknown",
    model: input.model || "unknown",
    tokens: {
      input: finite(input.tokens.input),
      output: finite(input.tokens.output),
      reasoning: finite(input.tokens.reasoning),
      cacheRead: finite(input.tokens.cacheRead),
      cacheWrite: finite(input.tokens.cacheWrite),
    },
    providerReportedCostUsd:
      input.providerReportedCostUsd === undefined ? undefined : finite(input.providerReportedCostUsd),
    occurredAt: input.occurredAt || new Date().toISOString(),
  }
  const paths = ledgerPaths()
  await appendDurably(paths.events, event)
  scheduleSync()
}

export async function syncPendingUsage(): Promise<void> {
  if (syncInFlight) return syncInFlight
  const baseUrl = process.env.EXPERT_AGENT_USAGE_API_BASE_URL?.trim()
  const token = process.env.EXPERT_AGENT_ACCESS_TOKEN?.trim()
  const id = projectId()
  if (!baseUrl || !token || !id) return

  syncInFlight = (async () => {
    const pending = (await pendingEvents()).filter((event) => event.projectId === id).slice(0, 50)
    if (pending.length === 0) {
      retryAttempt = 0
      return
    }
    const endpoint = new URL(`/api/devstudio/projects/${encodeURIComponent(id)}/usage/events`, baseUrl)
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ events: pending }),
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) {
        const retryable = response.status === 408 || response.status === 429 || response.status >= 500
        if (!retryable) {
          // Keep rejected events in the ledger for inspection and explicit reconciliation.
          retryAttempt = 8
          return
        }
        throw new Error(`Usage sync failed with HTTP ${response.status}`)
      }
      await appendDurably(ledgerPaths().acknowledgements, {
        type: "ack",
        eventIds: pending.map((event) => event.eventId),
        acknowledgedAt: new Date().toISOString(),
      } satisfies AckRecord)
      retryAttempt = 0
      if ((await pendingEvents()).some((event) => event.projectId === id)) scheduleSync(250)
    } catch {
      retryAttempt = Math.min(retryAttempt + 1, 8)
      const delays = [2000, 5000, 15000, 30000, 60000, 120000, 180000, 300000]
      scheduleSync(delays[retryAttempt - 1])
    }
  })().finally(() => {
    syncInFlight = undefined
  })
  return syncInFlight
}

export async function getUsageSummary(targetProjectId = projectId()): Promise<UsageSummary> {
  if (!targetProjectId) throw new Error("EXPERT_AGENT_PROJECT_ID is required to summarize project usage")
  const paths = ledgerPaths()
  const [all, pending] = await Promise.all([readRecords(paths.events), pendingEvents()])
  const events = all.filter(
    (record): record is LedgerEvent => record.type === "usage" && record.projectId === targetProjectId,
  )
  const summaryTokens: UsageTokens = { input: 0, output: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0 }
  for (const event of events) {
    summaryTokens.input += event.tokens.input
    summaryTokens.output += event.tokens.output
    summaryTokens.reasoning! += event.tokens.reasoning || 0
    summaryTokens.cacheRead! += event.tokens.cacheRead || 0
    summaryTokens.cacheWrite! += event.tokens.cacheWrite || 0
  }
  const canonical = events.map((event) => event.eventId).sort().join("\n")
  return {
    projectId: targetProjectId,
    sessionId: sessionId(),
    eventCount: events.length,
    pendingCount: pending.filter((event) => event.projectId === targetProjectId).length,
    tokens: summaryTokens,
    providerReportedCostUsd: events.reduce((sum, event) => sum + finite(event.providerReportedCostUsd), 0),
    lastEventId: events.at(-1)?.eventId,
    ledgerHash: createHash("sha256").update(canonical).digest("hex"),
  }
}

export async function settleProjectUsage(confirm: boolean): Promise<unknown> {
  if (!confirm) throw new Error("Project settlement requires explicit confirmation")
  const baseUrl = process.env.EXPERT_AGENT_USAGE_API_BASE_URL?.trim()
  const token = process.env.EXPERT_AGENT_ACCESS_TOKEN?.trim()
  const id = projectId()
  if (!baseUrl || !token || !id) throw new Error("Project settlement is not configured for this session")

  for (let attempt = 0; attempt < 12; attempt++) {
    await syncPendingUsage()
    const current = await getUsageSummary(id)
    if (current.pendingCount === 0) break
    await new Promise((resolve) => setTimeout(resolve, Math.min(1000 * 2 ** attempt, 15000)))
  }
  const summary = await getUsageSummary(id)
  if (summary.pendingCount > 0) {
    throw new Error(`Cannot settle yet: ${summary.pendingCount} usage events have not reached the server`)
  }
  const endpoint = new URL(`/api/devstudio/projects/${encodeURIComponent(id)}/usage/settle`, baseUrl)
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      settlementId: randomUUID(),
      sessionId: summary.sessionId,
      lastEventId: summary.lastEventId,
      eventCount: summary.eventCount,
      ledgerHash: summary.ledgerHash,
      confirm: true,
    }),
    signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) throw new Error(`Project settlement failed with HTTP ${response.status}`)
  return response.json()
}
