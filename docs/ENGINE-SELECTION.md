# Expert Agent engine selection

DevStudio starts one engine per terminal session through the root `expert-agent` launcher.

- `EXPERT_AGENT_ENGINE=opencode` selects the OpenCode-derived upstream engine.
- `EXPERT_AGENT_ENGINE=kilo` selects the Kilo engine and its Kilo-specific gateway, auth, indexing, memory, tools, and free search route.
- The standalone launcher also accepts `expert-agent --engine opencode` or `expert-agent --engine kilo`.

The launcher forwards arguments, environment, standard streams, and termination signals. It does not merge engine state or translate one engine's APIs into the other's. Each engine keeps its own lockfile, dependencies, config identifiers, storage, provider adapters, MCP support, session implementation, and server/API surface.

Only install dependencies for the selected engine in a runtime image. Do not install both engine dependency graphs into the same workspace. The selected engine's own `dev` script is the launch contract until a release build pipeline produces a tested standalone artifact.

## Compatibility policy

The user-facing executable and CLI brand are `expert-agent` / **Expert Agent**. Existing upstream package names, provider IDs, environment variables, protocol schemas, storage identifiers, and license notices remain intact where they are compatibility surfaces.
