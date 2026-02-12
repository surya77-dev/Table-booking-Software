import dayjs from "dayjs";

/** Default booking duration in minutes */
export const BOOKING_DURATION_MINUTES = 120;

/** Allowed duration options (minutes) and max */
export const DURATION_OPTIONS = [
  { value: 60, label: "1 hour" },
  { value: 90, label: "1.5 hours" },
  { value: 120, label: "2 hours" },
];
export const MAX_BOOKING_DURATION = 120;
export const MIN_BOOKING_DURATION = 60;

/**
 * Table definitions: id, number (display e.g. "1A"), capacity, type, category.
 * Category for staff filter: Regular, VIP, Smoking Room, Dinner.
 */
export const TABLES = [
  { id: "t1", number: "1A", capacity: 2, type: "2-seat", category: "Regular" },
  { id: "t2", number: "1B", capacity: 2, type: "2-seat", category: "Regular" },
  { id: "t3", number: "1C", capacity: 4, type: "4-seat", category: "Regular" },
  { id: "t4", number: "1D", capacity: 4, type: "4-seat", category: "Regular" },
  { id: "t5", number: "1E", capacity: 4, type: "4-seat", category: "VIP" },
  { id: "t6", number: "02A", capacity: 6, type: "6-seat", category: "Regular" },
  { id: "t7", number: "02B", capacity: 6, type: "6-seat", category: "Regular" },
  { id: "t8", number: "02C", capacity: 6, type: "6-seat", category: "Dinner" },
  { id: "t9", number: "02D", capacity: 6, type: "6-seat", category: "Dinner" },
  { id: "t10", number: "1F", capacity: 4, type: "4-seat", category: "Smoking Room" },
  { id: "t11", number: "1G", capacity: 4, type: "4-seat", category: "VIP" },
  { id: "t12", number: "1H", capacity: 4, type: "4-seat", category: "Regular" },
];

const SLOT_INTERVAL = 30;

/**
 * Parse "HH:mm" to minutes since midnight.
 */
function timeToMinutes(timeStr) {
  const [h, m] = (timeStr || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTimeStr(min) {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Check if booking overlaps time window [windowStartMin, windowEndMin) */
function bookingOverlapsWindow(booking, dateStr, windowStartMin, windowEndMin) {
  if (booking.date !== dateStr) return false;
  const bStart = timeToMinutes(booking.startTime);
  const bEnd = booking.vacatedAt ? timeToMinutes(booking.vacatedAt) : timeToMinutes(booking.endTime);
  return bStart < windowEndMin && bEnd > windowStartMin;
}

/**
 * Check if a time point falls inside a booking window, considering vacatedAt.
 * If booking is vacated_early, effective end is vacatedAt.
 */
function timeInBookingRange(requestMinutes, booking) {
  const start = timeToMinutes(booking.startTime);
  const end = timeToMinutes(booking.endTime);
  const effectiveEnd = booking.vacatedAt ? timeToMinutes(booking.vacatedAt) : end;
  return requestMinutes >= start && requestMinutes < effectiveEnd;
}

/**
 * Get active (non-cancelled) booking for a table at a given date and time.
 * Returns the booking and effective status for that moment.
 */
export function getBookingAtDateTime(bookings, tableId, dateStr, timeStr) {
  const requestMin = timeToMinutes(timeStr);
  const active = (bookings || []).filter(
    (b) =>
      b.tableId === tableId &&
      b.date === dateStr &&
      b.status !== "cancelled" &&
      timeInBookingRange(requestMin, b)
  );
  return active[0] || null;
}

/**
 * Get all overlapping active bookings for a table at a given date and time.
 * Used for per-seat availability (multiple bookings can share a table).
 */
export function getBookingsAtDateTime(bookings, tableId, dateStr, timeStr) {
  const requestMin = timeToMinutes(timeStr);
  return (bookings || []).filter(
    (b) =>
      b.tableId === tableId &&
      b.date === dateStr &&
      b.status !== "cancelled" &&
      timeInBookingRange(requestMin, b)
  );
}

/** Get seat indices reserved by a booking (supports legacy bookings without seatIndices). */
function getBookingSeatIndices(booking, capacity) {
  if (booking.seatIndices && Array.isArray(booking.seatIndices)) {
    return booking.seatIndices.filter((i) => i >= 0 && i < capacity);
  }
  const guests = booking.guests ?? 0;
  return Array.from({ length: Math.min(guests, capacity) }, (_, i) => i);
}

/**
 * Per-table availability for a given date and time. Supports per-seat booking:
 * multiple bookings can share a table; returns availableSeatIndices and bookedSeatIndices.
 * @returns {Record<string, { status, availableSeats, availableSeatIndices, bookedSeatIndices, overlappingBookings, currentBooking?, availableAt? }>}
 */
export function getTableAvailability(bookings, date, time) {
  if (!date || !time) {
    return TABLES.reduce((acc, t) => {
      const cap = t.capacity;
      acc[t.id] = {
        status: "available",
        availableSeats: cap,
        availableSeatIndices: Array.from({ length: cap }, (_, i) => i),
        bookedSeatIndices: [],
        overlappingBookings: [],
        currentBooking: null,
        availableAt: null,
      };
      return acc;
    }, {});
  }

  const dateStr = date.format ? date.format("YYYY-MM-DD") : date;
  const timeStr = time.format ? time.format("HH:mm") : time;
  const result = {};

  for (const table of TABLES) {
    const cap = table.capacity;
    const overlapping = getBookingsAtDateTime(bookings, table.id, dateStr, timeStr);

    const bookedSeatIndices = [];
    for (const b of overlapping) {
      for (const idx of getBookingSeatIndices(b, cap)) {
        if (!bookedSeatIndices.includes(idx)) bookedSeatIndices.push(idx);
      }
    }
    bookedSeatIndices.sort((a, b) => a - b);

    const availableSeatIndices = Array.from({ length: cap }, (_, i) => i).filter(
      (i) => !bookedSeatIndices.includes(i)
    );
    const availableSeats = availableSeatIndices.length;

    const status =
      availableSeats > 0
        ? overlapping.some((b) => b.status === "checked_in")
          ? "occupied"
          : overlapping.length > 0
            ? "booked"
            : "available"
        : "full";

    let currentBooking = overlapping[0] || null;
    let availableAt = null;
    if (overlapping.length > 0) {
      const lastEnd = overlapping.reduce((max, b) => {
        const end = b.vacatedAt ? timeToMinutes(b.vacatedAt) : timeToMinutes(b.endTime);
        return end > max ? end : max;
      }, 0);
      const h = Math.floor(lastEnd / 60) % 24;
      const m = lastEnd % 60;
      availableAt = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    result[table.id] = {
      status: availableSeats === 0 ? "full" : status,
      availableSeats,
      availableSeatIndices,
      bookedSeatIndices,
      overlappingBookings: overlapping,
      currentBooking,
      availableAt,
    };
  }

  return result;
}

/**
 * For guest view: is table available for N guests at this time?
 * True if no overlapping active booking, or overlapping but freed (vacated) and capacity allows.
 */
export function isTableAvailableForGuests(availability, tableId, guestCount) {
  const a = availability[tableId];
  if (!a) return false;
  if (a.status === "available") return true;
  return a.availableSeats >= guestCount;
}

export function getTableById(tableId) {
  return TABLES.find((t) => t.id === tableId) || null;
}

/** Filter tables by category */
export function getTablesByCategory(category) {
  if (!category || category === "all") return TABLES;
  return TABLES.filter((t) => t.category === category);
}

/**
 * Availability for a time window (for duration-aware booking).
 * Returns same shape as getTableAvailability but for [startTime, endTime).
 */
export function getTableAvailabilityForWindow(bookings, dateStr, startTimeStr, endTimeStr) {
  const startMin = timeToMinutes(startTimeStr);
  const endMin = timeToMinutes(endTimeStr);
  const result = {};

  for (const table of TABLES) {
    const cap = table.capacity;
    const overlapping = (bookings || []).filter(
      (b) => b.tableId === table.id && b.date === dateStr && b.status !== "cancelled" && bookingOverlapsWindow(b, dateStr, startMin, endMin)
    );

    const bookedSeatIndices = [];
    for (const b of overlapping) {
      for (const idx of getBookingSeatIndices(b, cap)) {
        if (!bookedSeatIndices.includes(idx)) bookedSeatIndices.push(idx);
      }
    }
    bookedSeatIndices.sort((a, b) => a - b);
    const availableSeatIndices = Array.from({ length: cap }, (_, i) => i).filter((i) => !bookedSeatIndices.includes(i));
    const availableSeats = availableSeatIndices.length;
    const status = availableSeats > 0 ? (overlapping.length > 0 ? "booked" : "available") : "full";

    let availableAt = null;
    if (overlapping.length > 0) {
      const lastEnd = overlapping.reduce((max, b) => {
        const end = b.vacatedAt ? timeToMinutes(b.vacatedAt) : timeToMinutes(b.endTime);
        return end > max ? end : max;
      }, 0);
      availableAt = minutesToTimeStr(lastEnd);
    }

    result[table.id] = {
      status: availableSeats === 0 ? "full" : status,
      availableSeats,
      availableSeatIndices,
      bookedSeatIndices,
      overlappingBookings: overlapping,
      currentBooking: overlapping[0] || null,
      availableAt,
    };
  }
  return result;
}

/**
 * Next slot when table is free for full duration (30-min aligned).
 */
export function getNextFreeSlot(bookings, tableId, dateStr, afterTimeStr, durationMinutes) {
  const afterMin = timeToMinutes(afterTimeStr);
  const maxMin = 24 * 60;
  for (let slotStart = afterMin; slotStart + durationMinutes <= maxMin; slotStart += SLOT_INTERVAL) {
    const slotEnd = slotStart + durationMinutes;
    const startStr = minutesToTimeStr(slotStart);
    const endStr = minutesToTimeStr(slotEnd);
    const av = getTableAvailabilityForWindow(bookings, dateStr, startStr, endStr);
    if ((av[tableId]?.availableSeats ?? 0) > 0) return startStr;
  }
  return null;
}

/** Period presets: [startHour, endHour] */
const PERIODS = {
  breakfast: [7, 10],
  lunch: [11, 14],
  dinner: [18, 21],
  any: [10, 22],
};

/**
 * Best available slots: find up to maxSlots options for guestCount with duration.
 * datePreset: 'today' | 'tomorrow' | 'dayAfter', period: 'lunch' | 'dinner' | 'any'
 */
export function getBestAvailableSlots(
  bookings,
  guestCount,
  durationMinutes,
  options = {}
) {
  const {
    datePreset = "tomorrow",
    period = "dinner",
    maxSlots = 5,
    customDateStr,
    customStartHour,
    customEndHour,
  } = options;

  const now = dayjs();
  const todayStr = now.format("YYYY-MM-DD");
  const nowMinutes = now.hour() * 60 + now.minute();
  const startDay =
    datePreset === "custom" && customDateStr
      ? dayjs(customDateStr, "YYYY-MM-DD")
      : datePreset === "today"
        ? now
        : datePreset === "tomorrow"
          ? now.add(1, "day")
          : now.add(2, "day");
  const dateStr = startDay.format("YYYY-MM-DD");

  let [periodStart, periodEnd] = PERIODS[period] || PERIODS.any;
  if (period === "custom" && typeof customStartHour === "number" && typeof customEndHour === "number") {
    periodStart = customStartHour;
    periodEnd = customEndHour;
  }
  const slots = [];
  const periodStartMin = periodStart * 60;
  const periodEndMin = periodEnd * 60;

  for (let slotMin = periodStartMin; slotMin + durationMinutes <= periodEndMin && slots.length < maxSlots; slotMin += SLOT_INTERVAL) {
    // Do not suggest slots that start in the past for "today"
    if (dateStr === todayStr && slotMin < nowMinutes) {
      continue;
    }
    const startStr = minutesToTimeStr(slotMin);
    const endStr = minutesToTimeStr(slotMin + durationMinutes);
    const av = getTableAvailabilityForWindow(bookings, dateStr, startStr, endStr);

    if (guestCount <= 6) {
      // Single-table suggestions for small/medium groups
      const tablesWithSpace = TABLES.filter((t) => (av[t.id]?.availableSeats ?? 0) >= guestCount);
      if (tablesWithSpace.length > 0) {
        slots.push({ dateStr, timeStr: startStr, tables: tablesWithSpace });
      }
    } else {
      // Large group: use adjacent/combinable table groups
      const groupSuggestions = getLargeGroupSuggestions(guestCount, durationMinutes, bookings, dateStr, startStr);
      if (groupSuggestions.length > 0) {
        // Prefer group with minimal extra seats above requested guestCount
        const sorted = [...groupSuggestions].sort(
          (a, b) => (a.totalSeats - guestCount) - (b.totalSeats - guestCount)
        );
        slots.push({
          dateStr,
          timeStr: startStr,
          tables: sorted[0].tables,
          groups: sorted,
        });
      }
    }
  }
  return slots;
}

/**
 * Alternative suggestions when no tables at chosen slot.
 * Returns { sameTimeBiggerTable: Table[], otherTimes: { dateStr, timeStr, tables }[] }
 */
export function getAlternativeSuggestions(bookings, dateStr, timeStr, guestCount, durationMinutes) {
  const startMin = timeToMinutes(timeStr);
  const endMin = startMin + durationMinutes;
  const startStr = timeStr;
  const endStr = minutesToTimeStr(endMin);
  const av = getTableAvailabilityForWindow(bookings, dateStr, startStr, endStr);

  const sameTimeBiggerTable = TABLES.filter((t) => {
    const a = av[t.id];
    return a && a.availableSeats > 0 && a.availableSeats < guestCount && t.capacity >= guestCount;
  });

  const otherTimes = [];
  for (let slotMin = startMin + SLOT_INTERVAL; slotMin + durationMinutes <= 24 * 60 && otherTimes.length < 3; slotMin += SLOT_INTERVAL) {
    const s = minutesToTimeStr(slotMin);
    const e = minutesToTimeStr(slotMin + durationMinutes);
    const a2 = getTableAvailabilityForWindow(bookings, dateStr, s, e);
    const tables = TABLES.filter((t) => (a2[t.id]?.availableSeats ?? 0) >= guestCount);
    if (tables.length > 0) otherTimes.push({ dateStr, timeStr: s, tables });
  }
  return { sameTimeBiggerTable, otherTimes };
}

/** Group tables into simple \"zones\" based on their number prefix (keeps groups near each other). */
function getZoneId(table) {
  const num = table.number || "";
  const match = num.match(/^\d+/);
  return match ? match[0] : "default";
}

/**
 * Suggest table combinations for large groups (e.g. 8 = 4+4 or 6+2).
 */
export function getLargeGroupSuggestions(guestCount, durationMinutes, bookings, dateStr, timeStr) {
  if (guestCount <= 6 || guestCount > 15) return [];

  const startMin = timeToMinutes(timeStr);
  const endStr = minutesToTimeStr(startMin + durationMinutes);
  const avWindow = getTableAvailabilityForWindow(bookings, dateStr, timeStr, endStr);

  // Group fully-free tables by zone so we keep parties together in the same area.
  const zoneMap = {};
  for (const t of TABLES) {
    const av = avWindow[t.id];
    if (!av || (av.availableSeats ?? 0) < t.capacity) continue; // only tables fully free
    const zoneId = getZoneId(t);
    if (!zoneMap[zoneId]) zoneMap[zoneId] = [];
    zoneMap[zoneId].push(t);
  }

  const candidates = [];

  Object.values(zoneMap).forEach((zoneTables) => {
    // Try combinations of up to 3 tables in the same zone.
    const n = zoneTables.length;
    for (let i = 0; i < n; i++) {
      const t1 = zoneTables[i];
      const cap1 = t1.capacity;
      if (cap1 >= guestCount && cap1 <= guestCount + 4) {
        candidates.push({ tables: [t1], totalSeats: cap1 });
      }
      for (let j = i + 1; j < n; j++) {
        const t2 = zoneTables[j];
        const cap2 = cap1 + t2.capacity;
        if (cap2 >= guestCount && cap2 <= guestCount + 4) {
          candidates.push({ tables: [t1, t2], totalSeats: cap2 });
        }
        for (let k = j + 1; k < n; k++) {
          const t3 = zoneTables[k];
          const cap3 = cap2 + t3.capacity;
          if (cap3 >= guestCount && cap3 <= guestCount + 4) {
            candidates.push({ tables: [t1, t2, t3], totalSeats: cap3 });
          }
        }
      }
    }
  });

  // Sort by how tightly they fit the guest count, then by fewer tables.
  candidates.sort((a, b) => {
    const extraA = a.totalSeats - guestCount;
    const extraB = b.totalSeats - guestCount;
    if (extraA !== extraB) return extraA - extraB;
    return a.tables.length - b.tables.length;
  });

  // Add human-readable label
  return candidates.map((c) => ({
    ...c,
    label: c.tables.map((t) => t.number).join(" + "),
  }));
}
