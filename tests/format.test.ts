import { describe, expect, it } from "vitest";
import { formatCompactUsd, toNumber } from "@/lib/format";

describe("formatCompactUsd", () => {
  it("keeps meaningful precision for small token values", () => {
    expect(formatCompactUsd(0.005471)).toBe("$0.005471");
    expect(formatCompactUsd(0.0000001)).toBe("<$0.000001");
  });

  it("uses compact notation for larger values", () => {
    expect(formatCompactUsd(78_400)).toBe("$78.4K");
    expect(formatCompactUsd(null)).toBe("N/A");
  });
});

describe("toNumber", () => {
  it("rejects non-finite input", () => {
    expect(toNumber("not-a-number")).toBeNull();
    expect(toNumber("")).toBeNull();
    expect(toNumber("1.25")).toBe(1.25);
  });
});
