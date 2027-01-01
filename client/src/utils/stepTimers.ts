export interface StepTimerSpec {
  id: string;
  label: string;
  durationSeconds: number;
}

const TIMER_REGEX =
  /(\d+(?:\.\d+)?)(?:\s*(?:[-–—]|to)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|hr|minutes?|mins?|min|seconds?|secs?|sec)\b/gi;

function toSeconds(value: number, rawUnit: string): number {
  const unit = rawUnit.toLowerCase();
  if (unit.startsWith("h")) return Math.round(value * 3600);
  if (unit.startsWith("s")) return Math.round(value);
  return Math.round(value * 60);
}

function normalizeUnitShort(rawUnit: string): string {
  const unit = rawUnit.toLowerCase();
  if (unit.startsWith("h")) return "hr";
  if (unit.startsWith("s")) return "sec";
  return "min";
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function extractTimersFromStep(
  stepText: string,
  stepIndex: number
): StepTimerSpec[] {
  const seen = new Set<number>();
  const timers: StepTimerSpec[] = [];
  TIMER_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TIMER_REGEX.exec(stepText)) !== null) {
    const startVal = Number(match[1]);
    const endVal = match[2] ? Number(match[2]) : undefined;
    const rawUnit = match[3];
    if (!Number.isFinite(startVal) || startVal <= 0) continue;

    // For ranges (e.g. "3–4 minutes"), use lower bound so cooks check early.
    const durationSeconds = toSeconds(startVal, rawUnit);
    if (durationSeconds < 10 || durationSeconds > 12 * 3600) continue;
    if (seen.has(durationSeconds)) continue;
    seen.add(durationSeconds);

    const shortUnit = normalizeUnitShort(rawUnit);
    const label = endVal && Number.isFinite(endVal)
      ? `${match[1]}–${match[2]} ${shortUnit}`
      : `${match[1]} ${shortUnit}`;

    timers.push({
      id: `step-${stepIndex}-${durationSeconds}`,
      label,
      durationSeconds
    });
  }

  return timers;
}
