import type { Argv } from "yargs"
import { cmd } from "../../../cli/cmd/cmd"

/**
 * Yargs descriptor for `expert-agent account` so `expert-agent --help` and `expert-agent help` document it.
 * Direct `kilo account ...` invocations still take the fast pre-yargs intercept in `src/index.ts`.
 */
export const KiloAccountCommand = cmd({
  command: "account [action]",
  describe: "manage Expert Agent account sign-in and organizations",
  builder: (yargs: Argv) =>
    yargs
      .command(
        "login",
        "sign in to your Expert Agent account",
        (y) => y.option("device", { describe: "use device code flow", type: "boolean" }),
        async () => {},
      )
      .command(
        "select-organization <id>",
        "select an Expert Agent organization or personal account",
        (y) =>
          y
            .positional("id", { describe: "organization UUID or `personal`", type: "string" })
            .option("device", { describe: "use device code flow", type: "boolean" }),
        async () => {},
      )
      .command("personal", "switch to your personal account", (y) => y, async () => {})
      .command("status", "show Expert Agent account sign-in and organization status", (y) => y, async () => {})
      .command("profile", "print Expert Agent account profile JSON", (y) => y, async () => {})
      .command("logout", "sign out of your Expert Agent account", (y) => y, async () => {}),
  async handler() {
    // Dynamic import defers account/keyring module loading to preserve CLI startup speed (see setup.ts).
    const { runAccount } = await import("../../account")
    const args = process.argv.slice(2)
    const start = args.indexOf("account")
    process.exitCode = await runAccount(start === -1 ? ["account"] : args.slice(start), "expert-agent")
  },
})
