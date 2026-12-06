import { describe, expect, it } from "vitest";
import { presetDateRange, validateReportRange } from "./report-dates";

describe("admin order report date helpers", () => {
  it("computes quick period presets accurately", () => {
    const ref = new Date(2026, 11, 15); // 15 Dec 2026
    expect(presetDateRange("this_month", ref)).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-15",
    });
    expect(presetDateRange("last_month", ref)).toEqual({
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    });
    expect(presetDateRange("last_30_days", ref)).toEqual({
      startDate: "2026-11-16",
      endDate: "2026-12-15",
    });
    expect(presetDateRange("this_year", ref)).toEqual({
      startDate: "2026-01-01",
      endDate: "2026-12-15",
    });
  });

  it("validates start/end ordering and 366-day cap", () => {
    expect(validateReportRange("2026-11-01", "2026-12-31")).toBeNull();
    expect(validateReportRange("2026-12-31", "2026-12-01")).toContain(
      "setelah",
    );
    expect(validateReportRange("2026-01-01", "2027-01-02")).toContain("366");
    expect(validateReportRange("", "2026-12-31")).toContain("Pilih");
  });
});
