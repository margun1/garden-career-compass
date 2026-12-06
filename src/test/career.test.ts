import { describe, expect, it } from "vitest";
import { averageProgress, careerYM, composeSchedule, csvCell, ddayLabel, totalCareerDays, validate, MENUS, type CareerRecord } from "@/lib/career";

const rec = (type: CareerRecord["type"], payload: CareerRecord["payload"], title = "t"): CareerRecord => ({
  id: Math.random().toString(), user_id: "u", type, title, payload, created_at: "", updated_at: "",
});

describe("career rules", () => {
  it("does not double count overlapping employment", () => {
    const r = [rec("employment", { start: "2020-01-01", end: "2020-12-31" }), rec("employment", { start: "2020-07-01", end: "2021-06-30" })];
    expect(totalCareerDays(r)).toBe(547);
  });
  it("counts current employment until today", () => {
    expect(totalCareerDays([rec("employment", { start: "2024-01-01", current: true })], "2024-01-10")).toBe(10);
  });
  it("converts days with 365/30", () => {
    expect(careerYM(400)).toEqual({ years: 1, months: 1 });
  });
  it("rejects end before start", () => {
    expect(validate(MENUS["employment"]!, { company: "A", start: "2024-02-01", end: "2024-01-01" })).not.toBeNull();
  });
  it("labels D-day", () => {
    expect(ddayLabel("2026-12-10", "2026-12-06")).toBe("D-4");
    expect(ddayLabel("2026-12-06", "2026-12-06")).toBe("D-Day");
    expect(ddayLabel("2026-12-01", "2026-12-06")).toBe("D+5");
  });
  it("averages goal progress, none when empty", () => {
    expect(averageProgress([rec("goal", { progress: 50 }), rec("goal", { progress: 100 })])).toBe(75);
    expect(averageProgress([])).toBeNull();
  });
  it("derives schedule from source records", () => {
    const s = composeSchedule([rec("certificate", { exam: "2026-12-20", renewal: "" }, "정보처리기사")]);
    expect(s).toHaveLength(1);
    expect(s[0]?.sourcePath).toBe("certificate");
  });
  it("neutralizes CSV formulas", () => {
    expect(csvCell("=SUM(A1)")).toBe(`"'=SUM(A1)"`);
  });
});
