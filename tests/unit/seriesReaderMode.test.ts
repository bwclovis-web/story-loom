import { describe, expect, it, vi } from "vitest";
import { membershipReaderEnabled, SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";

describe("retired WORDLY_SERIES_MEMBERSHIP_READER", () => {
  it("ignores the environment value and keeps membership reading on", () => {
    expect(membershipReaderEnabled({})).toBe(true);
    expect(membershipReaderEnabled({ [SERIES_MEMBERSHIP_READER_ENV]: "on" })).toBe(true);
    for (const value of ["", "ON", "On", "true", "1", "yes", " off", "on ", "enabled", "off"]) {
      expect(membershipReaderEnabled({ [SERIES_MEMBERSHIP_READER_ENV]: value })).toBe(true);
    }
  });

  it("reads process.env at call time and still ignores unsupported values", () => {
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "true");
    expect(membershipReaderEnabled()).toBe(true);
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
    expect(membershipReaderEnabled()).toBe(true);
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "OFF");
    expect(membershipReaderEnabled()).toBe(true);
    vi.unstubAllEnvs();
  });
});
