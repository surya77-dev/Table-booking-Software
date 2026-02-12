/**
 * Build .ics file content for a table booking (frontend-only).
 * Used for "Add to calendar" on the confirmation page.
 * @param {{ date: string, startTime: string, endTime: string, tablesLabel: string, guestCount: number }} options
 * @returns {string} .ics file content
 */
export function buildIcsForBooking(options) {
  const { date, startTime, endTime, tablesLabel, guestCount } = options;
  if (!date || !startTime || !endTime) return "";

  // ICS format: YYYYMMDDTHHmmss
  const formatIcsDateTime = (dateStr, timeStr) => {
    const [h, m] = (timeStr || "00:00").split(":").map(Number);
    const d = (dateStr || "").replace(/-/g, "");
    return `${d}T${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}00`;
  };

  const dtStart = formatIcsDateTime(date, startTime);
  const dtEnd = formatIcsDateTime(date, endTime);
  const summary = "Table reservation";
  const description = `Tables: ${tablesLabel || "—"} · ${guestCount ?? 0} guest(s)`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TableBooking//EN",
    "BEGIN:VEVENT",
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description.replace(/\n/g, "\\n")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

/**
 * Trigger download of .ics file for the given booking.
 * @param {string} icsContent - Output of buildIcsForBooking
 * @param {string} filename - e.g. "booking.ics"
 */
export function downloadIcs(icsContent, filename = "booking.ics") {
  if (!icsContent) return;
  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
