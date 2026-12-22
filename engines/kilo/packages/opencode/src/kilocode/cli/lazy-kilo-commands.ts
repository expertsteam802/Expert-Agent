import { lazy } from "@/kilocode/cli/lazy-commands"

export const KiloConsoleCommand = lazy({
  command: "console",
  describe: "open or stop the local Expert Agent Console (deprecated)",
  load: async () => (await import("@/kilocode/cli/cmd/console")).KiloConsoleCommand,
})

export const CloudCommand = lazy({
  command: "cloud",
  describe: "run Cloud Agent tasks",
  load: async () => (await import("@/kilocode/cli/cmd/cloud")).CloudCommand,
})

export const RollCallCommand = lazy({
  command: "roll-call <filter>",
  describe: "batch-test text models matching a filter for connectivity and latency",
  load: async () => (await import("@/kilocode/cli/cmd/roll-call")).RollCallCommand,
})

export const KiloAccountCommand = lazy({
  command: "account [action]",
  describe: "manage Expert Agent account sign-in and organizations",
  load: async () => (await import("@/kilocode/cli/cmd/account")).KiloAccountCommand,
})

export const ProfileCommand = lazy({
  command: "profile",
  describe: "show DevStudio account profile",
  load: async () => (await import("@/kilocode/cli/cmd/profile")).ProfileCommand,
})

export const AutoCommand = lazy({
  command: "auto",
  describe: "custom auto routers: register client models and run client evals",
  load: async () => (await import("@/kilocode/cli/cmd/auto")).AutoCommand,
})

export const RemoteCommand = lazy({
  command: "remote",
  describe: "enable remote connection for real-time session relay",
  load: async () => (await import("@/cli/cmd/remote")).RemoteCommand,
})

export const DaemonCommand = lazy({
  command: "daemon",
  describe: "manage the local Expert Agent background service",
  load: async () => (await import("@/kilocode/cli/cmd/daemon")).DaemonCommand,
})

export const ConfigCLICommand = lazy({
  command: "config",
  describe: "configuration tools",
  load: async () => (await import("@/cli/cmd/config")).ConfigCommand,
})

export const WorktreeCommand = lazy({
  command: "worktree",
  describe: "manage git worktrees",
  load: async () => (await import("@/kilocode/cli/cmd/worktree")).WorktreeCommand,
})

export const PtySmokeCommand = lazy({
  command: "__pty-smoke",
  describe: false,
  load: async () => (await import("@/kilocode/cli/cmd/pty-smoke")).PtySmokeCommand,
})

export const DevSetupCommand = lazy({
  command: "dev-setup",
  describe: "install an `expert-agent-dev` shell alias for this checkout",
  load: async () => (await import("@/kilocode/cli/dev-setup")).DevSetupCommand,
})

export const DevAliasCommand = lazy({
  command: "dev-alias [shell]",
  describe: false,
  load: async () => (await import("@/kilocode/cli/dev-setup")).DevAliasCommand,
})
