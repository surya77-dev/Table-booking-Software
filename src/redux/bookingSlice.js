import { createSlice } from "@reduxjs/toolkit";
import { getInitialBookings } from "@/mocks/initialBookings";

export const BOOKING_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  CHECKED_IN: "checked_in",
  VACATED: "vacated",
  VACATED_EARLY: "vacated_early",
  CANCELLED: "cancelled",
};

const initialState = {
  /** All bookings (single source of truth for availability & list) */
  bookings: getInitialBookings(),
  /** Last created booking for guest success message */
  bookingData: null,
  /** Group ID of the last confirmed booking (for confirmation page) */
  lastConfirmedGroupId: null,
  bookingStatus: null,
  error: null,
  /** Guest flow: table + slot selection */
  selectedTable: null,
  selectedSlot: null,
  /** Multi-table selection: all tables included in the current booking */
  selectedTables: [],
  /** Seats selected per table id (for multi-table bookings) */
  selectedSeatsByTable: {},
  /** Flattened indices kept for backwards compatibility / total count */
  selectedSeatIndices: [],
  /** Booking duration in minutes (60, 90, 120) */
  bookingDurationMinutes: 120,
  /** Submit phase: null | 'confirming' | 'confirmed' for loading/feedback */
  submitPhase: null,
  /** Waitlist: { id, partySize, contactName, email, phone, preferredDate, timeRangeStart, timeRangeEnd, createdAt, status } */
  waitlist: [],
  /** Desired party size entered by user (used to cap seat selection) */
  partySize: null,
  /** Staff: selected reservation for detail panel */
  selectedReservation: null,
  /** Staff: category filter for table map */
  categoryFilter: "Regular",
  /** Staff: active tab - reservation_list | reservation_detail | table_reservation | waitlist */
  activeTab: "table_reservation",
};

const bookingSlice = createSlice({
  name: "booking",
  initialState,
  reducers: {
    createBooking: (state, action) => {
      const payload = action.payload;
      state.error = null;
      state.bookings.push(payload);
      state.bookingData = payload;
      state.lastConfirmedGroupId = payload.groupId ?? null;
      state.bookingStatus = BOOKING_STATUS.PENDING;
      state.submitPhase = "confirmed";
    },
    updateBookingStatus: (state, action) => {
      const { status } = action.payload;
      if (state.bookingStatus) {
        state.bookingStatus = status;
        state.error = null;
      }
    },
    cancelBooking: (state) => {
      if (state.bookingStatus) {
        state.bookingStatus = BOOKING_STATUS.CANCELLED;
        state.error = null;
      }
    },
    setBookingError: (state, action) => {
      state.error = action.payload;
    },
    resetBooking: (state) => {
      state.bookingData = null;
      state.lastConfirmedGroupId = null;
      state.bookingStatus = null;
      state.error = null;
      state.selectedTable = null;
      state.selectedSlot = null;
      state.selectedTables = [];
      state.selectedSeatsByTable = {};
      state.selectedSeatIndices = [];
      state.submitPhase = null;
    },
    setBookingDuration: (state, action) => {
      const v = action.payload;
      if ([60, 90, 120].includes(v)) state.bookingDurationMinutes = v;
    },
    setPartySize: (state, action) => {
      const v = action.payload;
      state.partySize = typeof v === "number" && v > 0 ? v : null;
    },
    setSubmitPhase: (state, action) => {
      state.submitPhase = action.payload;
    },
    addToWaitlist: (state, action) => {
      const entry = {
        ...action.payload,
        id: `wl-${Date.now()}`,
        createdAt: new Date().toISOString(),
        status: "waiting",
      };
      state.waitlist.push(entry);
    },
    removeFromWaitlist: (state, action) => {
      state.waitlist = state.waitlist.filter((w) => w.id !== action.payload);
    },
    markWaitlistNotified: (state, action) => {
      const w = state.waitlist.find((x) => x.id === action.payload);
      if (w) w.status = "notified";
    },
    convertWaitlistToBooking: (state, action) => {
      const w = state.waitlist.find((x) => x.id === action.payload);
      if (w) w.status = "converted";
    },
    setTableSelection: (state, action) => {
      state.selectedTable = action.payload?.table ?? null;
      state.selectedSlot = action.payload?.slot ?? null;
      state.selectedTables = state.selectedTable ? [state.selectedTable] : [];
      state.selectedSeatsByTable = {};
      state.selectedSeatIndices = [];
    },
    /** Toggle a table in the current multi-table selection (keeps same slot). */
    toggleTableSelection: (state, action) => {
      const table = action.payload;
      if (!table || !table.id) return;
      if (!state.selectedTables) state.selectedTables = [];
      if (!state.selectedSeatsByTable) state.selectedSeatsByTable = {};
      const idx = state.selectedTables.findIndex((t) => t.id === table.id);
      if (idx >= 0) {
        state.selectedTables.splice(idx, 1);
        delete state.selectedSeatsByTable[table.id];
      } else {
        state.selectedTables.push(table);
      }
      // Keep selectedTable as first selected (or null)
      state.selectedTable = state.selectedTables[0] || null;
      // Recompute flattened indices
      state.selectedSeatIndices = Object.values(state.selectedSeatsByTable || {}).flat();
    },
    /** Replace selected seats for a given table id. */
    setSelectedSeatsForTable: (state, action) => {
      const { tableId, seats } = action.payload || {};
      if (!tableId) return;
      if (!state.selectedSeatsByTable) state.selectedSeatsByTable = {};
      state.selectedSeatsByTable[tableId] = Array.isArray(seats) ? seats : [];
      // Recompute flattened indices
      state.selectedSeatIndices = Object.values(state.selectedSeatsByTable).flat();
    },
    /** Legacy: set flat indices directly (kept for backwards compatibility). */
    setSelectedSeatIndices: (state, action) => {
      state.selectedSeatIndices = Array.isArray(action.payload) ? action.payload : [];
    },
    clearTableSelection: (state) => {
      state.selectedTable = null;
      state.selectedSlot = null;
       state.selectedTables = [];
       state.selectedSeatsByTable = {};
      state.selectedSeatIndices = [];
    },
    setSelectedReservation: (state, action) => {
      state.selectedReservation = action.payload ?? null;
    },
    setCategoryFilter: (state, action) => {
      state.categoryFilter = action.payload ?? "Regular";
    },
    setActiveTab: (state, action) => {
      state.activeTab = action.payload ?? "table_reservation";
    },
    /** Free entire table early: set status and vacatedAt to now */
    freeTableEarly: (state, action) => {
      const id = action.payload;
      const b = state.bookings.find((x) => x.id === id);
      if (b && !["vacated", "vacated_early", "cancelled"].includes(b.status)) {
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        b.status = "vacated_early";
        b.vacatedAt = timeStr;
        b.occupiedSeats = 0;
      }
    },
    /** Free N seats (e.g. 1 person left). If occupiedSeats becomes 0, treat as vacated */
    freeSeats: (state, action) => {
      const { bookingId, count } = action.payload;
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b || ["vacated", "vacated_early", "cancelled"].includes(b.status))
        return;
      const current = b.occupiedSeats ?? b.guests ?? 0;
      const next = Math.max(0, current - (count || 1));
      b.occupiedSeats = next;
      if (next === 0) {
        const now = new Date();
        b.vacatedAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        b.status = "vacated_early";
      }
    },
    /** Check-in: set status and checkedInAt */
    checkIn: (state, action) => {
      const id = action.payload;
      const b = state.bookings.find((x) => x.id === id);
      if (b && b.status === "confirmed") {
        const now = new Date();
        b.checkedInAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        b.status = "checked_in";
      }
    },
  },
});

export const {
  createBooking,
  updateBookingStatus,
  cancelBooking,
  setBookingError,
  resetBooking,
  setTableSelection,
  toggleTableSelection,
  setSelectedSeatsForTable,
  setSelectedSeatIndices,
  clearTableSelection,
  setBookingDuration,
  setPartySize,
  setSubmitPhase,
  addToWaitlist,
  removeFromWaitlist,
  markWaitlistNotified,
  convertWaitlistToBooking,
  setSelectedReservation,
  setCategoryFilter,
  setActiveTab,
  freeTableEarly,
  freeSeats,
  checkIn,
} = bookingSlice.actions;

export default bookingSlice.reducer;
