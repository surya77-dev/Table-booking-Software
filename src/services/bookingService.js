/**
 * Booking service layer - API-ready.
 * All functions are async and return mocked responses.
 * Replace with real API calls when backend is available.
 */

/** Simulated network delay (ms) */
const MOCK_DELAY = 400;

function delay(ms = MOCK_DELAY) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Submits a booking (mock).
 * @param {Object} payload - Booking form data
 * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
 */
export async function submitBooking(payload) {
  await delay();
  // Mock success - in production would POST to API
  return {
    success: true,
    data: {
      id: `booking-${Date.now()}`,
      ...payload,
      createdAt: new Date().toISOString(),
    },
  };
}

/**
 * Updates booking status (mock).
 * @param {string} bookingId - Booking ID
 * @param {string} status - New status
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function updateBookingStatus(bookingId, status) {
  await delay(200);
  return { success: true };
}

/**
 * Cancels a booking (mock).
 * @param {string} bookingId - Booking ID
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function cancelBooking(bookingId) {
  await delay(200);
  return { success: true };
}

/**
 * Fetches unavailable slots for a date (mock).
 * Ready for API: GET /api/slots?date=YYYY-MM-DD
 * @param {string} dateStr - Date in YYYY-MM-DD
 * @returns {Promise<string[]>} Array of unavailable "HH:mm" slots
 */
export async function getUnavailableSlots(dateStr) {
  await delay(100);
  // Mock - return empty or predefined slots; replace with API call
  return [];
}
