/** Booking status for SaaS flow (API-ready) */
export const BOOKING_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  CHECKED_IN: "checked_in",
  VACATED: "vacated",
  VACATED_EARLY: "vacated_early",
  CANCELLED: "cancelled",
};

/** Table status derived from bookings */
export const TABLE_STATUS = {
  AVAILABLE: "available",
  BOOKED: "booked",
  OCCUPIED: "occupied",
  VACATED_EARLY: "vacated_early",
  CLEANING: "cleaning",
};

/** Category filter options */
export const TABLE_CATEGORIES = ["Regular", "VIP", "Smoking Room", "Dinner"];
