import { describe, expect, test } from "bun:test"
import { resolveEngine } from "../src/engine"

describe("Expert Agent engine selection", () => {
  test("defaults to the existing OpenCode runtime", () => {
    expect(resolveEngine(undefined)).toBe("opencode")
    expect(resolveEngine("")).toBe("opencode")
  })

  test("selects Kilo without changing its internal engine identity", () => {
    expect(resolveEngine("kilo")).toBe("kilo")
    expect(resolveEngine(" KILO ")).toBe("kilo")
  })

  test("accepts the short OpenCode alias", () => {
    expect(resolveEngine("open")).toBe("opencode")
  })

  test("rejects unknown engine values", () => {
    expect(() => resolveEngine("unknown")).toThrow(/Unsupported engine/)
  })
})
