# Expert Agent

Private source monorepo for the ExpertsTeam DevStudio terminal agent.

## Engines

- `engines/opencode/` — OpenCode-derived engine, independently maintained.
- `engines/kilo/` — Kilo engine, independently maintained, including its Kilo-specific gateway, authentication, indexing, memory, tools, MCP support, and free search route.

Both engines expose the same product-facing CLI identity: **Expert Agent**. The source trees remain isolated; engine-specific APIs, providers, storage, environment variables, and compatibility identifiers are not merged or rewritten.

## Select an engine

The root launcher starts only one engine per session:

```sh
# Existing default runtime
bun src/index.ts

# Select Kilo
EXPERT_AGENT_ENGINE=kilo bun src/index.ts

# Or pass an explicit selector
bun src/index.ts --engine kilo
```

Install dependencies only for the selected engine before launching it:

```sh
cd engines/opencode && bun install --frozen-lockfile
# or
cd engines/kilo && bun install --frozen-lockfile
```

The root selector tests are run with `bun test ./test`. CI separately installs and typechecks each engine.

## Project usage accounting

Both engines write normalized provider-turn usage to the same durable, append-only local ledger before the turn is considered complete. The write is local; generation does not wait for the billing API. A background outbox uploads batches to the DevStudio usage endpoint and records acknowledgements separately so retries are idempotent. Pending records are retried on the next Expert Agent launch.

The terminal runtime supplies these session-scoped variables:

- `EXPERT_AGENT_PROJECT_ID` — DevStudio project UUID.
- `EXPERT_AGENT_SESSION_ID` — terminal session UUID.
- `EXPERT_AGENT_ACCESS_TOKEN` — short-lived terminal session credential; never use a Supabase service-role key here.
- `EXPERT_AGENT_USAGE_API_BASE_URL` — ExpertsTeam site origin.
- `EXPERT_AGENT_PROJECT_DIR` — mounted project directory.
- `EXPERT_AGENT_LEDGER_DIR` — durable ledger directory, preferably on persistent project storage.

The ledger contains provider/model identifiers, token counts, timestamps, and optional provider-reported cost metadata. It does not store prompts or generated source content. Server-side pricing is authoritative; client cost metadata is informational only. A settlement must explicitly confirm the project and must not proceed while any event remains unacknowledged.

**Important runtime requirement:** `EXPERT_AGENT_LEDGER_DIR` must be mounted to storage that survives deletion of an InstaBox machine, or the terminal shutdown path must checkpoint the ledger to the server before deleting that machine. A machine-local path alone is not a crash-safe project ledger.

**Settlement rollout boundary:** the current implementation records and synchronizes provisional usage and checkpoints unacknowledged events before InstaBox deletion. The final credit settlement endpoint and DevStudio **Finish Project** confirmation UI must remain disabled until server-side model rates and the credits-per-currency conversion are configured. Do not charge using client-reported cost.

## Branding and compatibility

The executable and product-facing terminal identity are `expert-agent` / **Expert Agent**. The Kilo and OpenCode internals retain their original package identities, provider IDs, environment variables, protocol schemas, storage identifiers, and compatibility APIs where changing them would break existing functionality. Kilo-specific free gateway and search behavior remains in the Kilo engine.

## Licensing and upstream notices

This repository preserves each engine's original MIT license and copyright notices. OpenCode and Kilo remain separately attributed upstream projects; custom branding does not remove those notices.

## Imported source snapshot

- OpenCode: upstream `anomalyco/opencode`, branch `dev`, CLI package version `2.6.7`.
- Kilo: upstream `Kilo-Org/kilocode`, branch `main`, CLI package version `7.10.0`.

Some upstream Git LFS media objects were unavailable at their origin (including objects returning 404). Only unresolved LFS pointer placeholders were omitted; the affected paths are recorded in [UPSTREAM-LFS-ASSETS-OMITTED.md](./UPSTREAM-LFS-ASSETS-OMITTED.md). Source files and normal repository files were imported.

## Production integration status

Do not change DevStudio's production installers to this repository until both selected-engine artifacts are built, smoke-tested, and published. The existing working DevStudio runtime remains the fallback until that verification is complete.
