import { describe, expect, it } from "vitest";
import { extractTimersFromStep, formatCountdown } from "../client/src/utils/stepTimers.js";

describe("stepTimers", () => {
  it("extracts minutes, ranges (using lower bound), hours, and seconds from steps", () => {
    const timers = extractTimersFromStep(
      "Sear 4 minutes per side, simmer 8–10 min, then rest 30 seconds or bake 1 hour.",
      0
    );

    expect(timers.map((t) => t.durationSeconds)).toEqual([240, 480, 30, 3600]);
    expect(timers[0].label).toBe("4 min");
    expect(timers[1].label).toBe("8–10 min");
    expect(timers[2].label).toBe("30 sec");
    expect(timers[3].label).toBe("1 hr");
  });

  it("deduplicates identical durations within the same step and formats countdowns", () => {
    const timers = extractTimersFromStep("Cook 5 minutes, flip, and cook 5 min more.", 2);
    expect(timers).toHaveLength(1);
    expect(timers[0].durationSeconds).toBe(300);

    expect(formatCountdown(125)).toBe("2:05");
    expect(formatCountdown(3665)).toBe("1:01:05");
    expect(formatCountdown(0)).toBe("0:00");
  });
});
