import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);

/** Minimum guests for a booking */
export const MIN_GUESTS = 1;

/** Time slot interval in minutes */
export const SLOT_INTERVAL_MINUTES = 30;

/**
 * Returns the default date and time (next available 30-min slot from now).
 * Used when user first visits the booking page.
 * @returns {{ date: dayjs.Dayjs, time: dayjs.Dayjs }}
 */
export function getDefaultSlot() {
  const now = dayjs();
  let slotMin = Math.ceil((now.minute() + 1) / SLOT_INTERVAL_MINUTES) * SLOT_INTERVAL_MINUTES;
  let slotHour = now.hour();
  if (slotMin >= 60) {
    slotMin = 0;
    slotHour += 1;
  }
  if (slotHour >= 24) {
    return {
      date: now.add(1, "day").startOf("day"),
      time: dayjs("00:00", "HH:mm"),
    };
  }
  const timeStr = `${String(slotHour).padStart(2, "0")}:${String(slotMin).padStart(2, "0")}`;
  return {
    date: now.startOf("day"),
    time: dayjs(timeStr, "HH:mm"),
  };
}

/**
 * Checks if a time slot is in the past for the given date.
 * @param {dayjs.Dayjs} date - Selected booking date
 * @param {dayjs.Dayjs} time - Selected time
 * @returns {boolean} True if slot is in the past
 */
export function isSlotInPast(date, time) {
  if (!date || !time) return false;
  const slotDateTime = date
    .hour(time.hour())
    .minute(time.minute())
    .second(0)
    .millisecond(0);
  return slotDateTime.isBefore(dayjs(), "minute");
}

/**
 * Validates guest count against max allowed.
 * @param {number} guests - Number of guests
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateGuestCount(guests) {
  if (guests == null || guests < MIN_GUESTS) {
    return { valid: false, message: `At least ${MIN_GUESTS} guest is required.` };
  }
  return { valid: true };
}

/**
 * Mock: list of unavailable time slots per date (for demo).
 * In production this would come from an API.
 * Format: "YYYY-MM-DD" -> array of "HH:mm" strings
 */
const MOCK_UNAVAILABLE_SLOTS = {
  [dayjs().add(1, "day").format("YYYY-MM-DD")]: ["12:00", "12:30", "19:00"],
  [dayjs().add(2, "day").format("YYYY-MM-DD")]: ["18:00", "18:30", "19:00", "19:30"],
};

/**
 * Returns unavailable time strings ("HH:mm") for a date (for picker disabling).
 * @param {dayjs.Dayjs} date - Booking date
 * @returns {string[]}
 */
export function getUnavailableSlotsForDate(date) {
  if (!date) return [];
  const key = date.format("YYYY-MM-DD");
  return MOCK_UNAVAILABLE_SLOTS[key] || [];
}

/**
 * Checks if a slot is unavailable (mock data).
 * @param {dayjs.Dayjs} date - Booking date
 * @param {dayjs.Dayjs} time - Time slot
 * @returns {boolean}
 */
export function isSlotUnavailable(date, time) {
  if (!date || !time) return false;
  const dateKey = date.format("YYYY-MM-DD");
  const timeStr = time.format("HH:mm");
  const unavailable = MOCK_UNAVAILABLE_SLOTS[dateKey];
  return Array.isArray(unavailable) && unavailable.includes(timeStr);
}

/**
 * Full validation for a selected date + time slot.
 * @param {dayjs.Dayjs} date - Booking date
 * @param {dayjs.Dayjs} time - Booking time
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateSlot(date, time) {
  if (!date) return { valid: false, message: "Please select a date." };
  if (!time) return { valid: false, message: "Please select a time." };
  if (isSlotInPast(date, time)) {
    return { valid: false, message: "This time slot has already passed." };
  }
  if (isSlotUnavailable(date, time)) {
    return { valid: false, message: "This time slot is not available." };
  }
  return { valid: true };
}
