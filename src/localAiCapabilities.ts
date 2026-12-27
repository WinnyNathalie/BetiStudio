export type LocalAiCapabilities = {
  webgpu: boolean;
  wasm: boolean;
  cacheStorage: boolean;
  deviceMemoryGB: number | null;
  recommendedTier: "webgpu" | "wasm-only" | "unsupported";
};

/**
 * Inspects browser runtime capabilities for future opt-in local AI models
 * without downloading any weights or making network requests.
 */
export function detectLocalAiCapabilities(): LocalAiCapabilities {
  const hasNav = typeof navigator !== "undefined";
  const webgpu = Boolean(hasNav && "gpu" in navigator && (navigator as { gpu?: unknown }).gpu);
  const wasm = typeof WebAssembly === "object" && typeof WebAssembly.instantiate === "function";
  const cacheStorage = typeof caches !== "undefined";
  const mem =
    hasNav && "deviceMemory" in navigator
      ? Number((navigator as { deviceMemory?: number }).deviceMemory)
      : NaN;
  const deviceMemoryGB = Number.isFinite(mem) && mem > 0 ? mem : null;

  const recommendedTier: LocalAiCapabilities["recommendedTier"] = webgpu
    ? "webgpu"
    : wasm
      ? "wasm-only"
      : "unsupported";

  return {
    webgpu,
    wasm,
    cacheStorage,
    deviceMemoryGB,
    recommendedTier,
  };
}
