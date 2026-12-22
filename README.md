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
