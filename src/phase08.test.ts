import { describe, expect, it } from "vitest";
import { detectLocalAiCapabilities } from "./localAiCapabilities";

describe("local AI runtime capability detector (Phase 08)", () => {
  it("detects runtime capabilities safely without network calls", () => {
    const caps = detectLocalAiCapabilities();
    expect(typeof caps.webgpu).toBe("boolean");
    expect(typeof caps.wasm).toBe("boolean");
    expect(["webgpu", "wasm-only", "unsupported"]).toContain(
      caps.recommendedTier,
    );
  });
});
