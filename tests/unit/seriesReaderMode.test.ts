import { afterEach, describe, expect, it, vi } from "vitest";
import { membershipReaderEnabled, SERIES_MEMBERSHIP_READER_ENV } from "@/server/services/seriesReaderMode";

describe("WORDLY_SERIES_MEMBERSHIP_READER", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("enables only the exact value on", () => {
    expect(membershipReaderEnabled({})).toBe(false);
    expect(membershipReaderEnabled({ [SERIES_MEMBERSHIP_READER_ENV]: "on" })).toBe(true);
    for (const value of ["", "ON", "On", "true", "1", "yes", " off", "on ", "enabled"]) {
      expect(membershipReaderEnabled({ [SERIES_MEMBERSHIP_READER_ENV]: value })).toBe(false);
    }
  });

  it("reads process.env at call time and ignores unsupported values", () => {
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "true");
    expect(membershipReaderEnabled()).toBe(false);
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "on");
    expect(membershipReaderEnabled()).toBe(true);
    vi.stubEnv(SERIES_MEMBERSHIP_READER_ENV, "ON");
    expect(membershipReaderEnabled()).toBe(false);
  });
});
