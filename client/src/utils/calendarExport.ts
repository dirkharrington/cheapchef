import { DAYS_OF_WEEK, type WeeklyMenu } from "../../../shared/types";

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatIcsLocalDateTime(date: Date, hour: number, minute: number): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}00`;
}

function getUpcomingMonday(from = new Date()): Date {
  const base = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const jsDay = base.getDay(); // 0=Sun, 1=Mon, ...
  const diff = jsDay === 1 ? 0 : (8 - jsDay) % 7;
  base.setDate(base.getDate() + diff);
  return base;
}

export function buildMenuCalendarIcs(
  menu: WeeklyMenu,
  weekStartDate?: Date
): string {
  const startMonday = weekStartDate
    ? new Date(weekStartDate.getFullYear(), weekStartDate.getMonth(), weekStartDate.getDate())
    : getUpcomingMonday();

  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CheapChef//Publix BOGO Weekly Menu//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`CheapChef Menu (${menu.validRange || "This Week"})`)}`
  ];

  for (const day of menu.days) {
    if (day.skipped) continue;
    const offset = DAYS_OF_WEEK.indexOf(day.day);
    if (offset === -1) continue;

    const eventDate = new Date(startMonday);
    eventDate.setDate(startMonday.getDate() + offset);

    const bogoLine =
      day.bogoItemsUsed.length > 0
        ? `BOGO deals: ${day.bogoItemsUsed.join(", ")}`
        : "BOGO deals: None";
    const ingredientsLine = day.ingredients
      .map((ing) => `- ${ing.amount} ${ing.name}`)
      .join("\n");
    const description = [
      day.summary,
      `Prep: ${day.prepMinutes}m | Cook: ${day.cookMinutes}m | Servings: ${day.servings}`,
      `Est. cost: $${day.costBreakdown.estimatedCost.toFixed(2)} (Save $${day.costBreakdown.bogoSavings.toFixed(2)})`,
      bogoLine,
      "",
      "Ingredients:",
      ingredientsLine
    ].join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${menu.id}-${day.day.toLowerCase()}@cheapchef.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatIcsLocalDateTime(eventDate, 18, 0)}`,
      `DTEND:${formatIcsLocalDateTime(eventDate, 19, 0)}`,
      `SUMMARY:${escapeIcsText(`Dinner: ${day.title}`)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

export function downloadMenuCalendarIcs(menu: WeeklyMenu): void {
  const ics = buildMenuCalendarIcs(menu);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cheapchef-weekly-menu.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
