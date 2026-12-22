# Expert Agent

Private source monorepo for the ExpertsTeam DevStudio CLI.

## Engine layout

- `engines/opencode/` — upstream OpenCode source, maintained as an independently selectable engine.
- `engines/kilo/` — Kilo's OpenCode-derived source, including Kilo-specific functionality, maintained separately.

Keep the two source trees isolated. Kilo contains its own gateway, authentication, search, tools, telemetry, and fork-specific behavior.

## Branding and licensing

The product-facing CLI identity is **Expert Agent**. Rebranding must not remove upstream license files, copyright notices, attribution, compatibility APIs, provider identifiers, or engine-specific functionality. Preserve each engine's original MIT license and notices.

## Runtime policy

DevStudio must launch only the selected engine. Do not switch production installers to this repository until both engines have been imported, branded, built, tested, and published as verified artifacts. Preserve Kilo's free gateway and search functionality.
