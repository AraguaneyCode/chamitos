import { describe, expect, it } from "vitest";

import { fitWithin, outputType } from "./image";

describe("fitWithin", () => {
  it("caps the longest side and keeps aspect ratio", () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(1000, 3000, 1600)).toEqual({ width: 533, height: 1600 });
  });
  it("never upscales", () =>
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 }));
});

describe("outputType", () => {
  it("prefers webp, falls back to jpeg when the browser can't encode webp", () => {
    expect(outputType("image/webp")).toEqual({ type: "image/webp", ext: "webp" });
    expect(outputType("image/png")).toEqual({ type: "image/jpeg", ext: "jpg" });
  });
});
