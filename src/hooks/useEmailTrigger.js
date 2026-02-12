/**
 * Placeholder hook for email triggering after booking.
 * No actual email logic - console log / mock only.
 * Ready for backend integration (e.g. call POST /api/send-confirmation).
 */

export function useEmailTrigger() {
  const triggerBookingEmail = (bookingData) => {
    // Placeholder: in production would call API to send confirmation email
    if (process.env.NODE_ENV !== "production") {
      console.log("[Email Trigger Placeholder] Would send confirmation for:", {
        to: bookingData?.email,
        customerName: bookingData?.customerName,
        date: bookingData?.date,
        time: bookingData?.time,
        guests: bookingData?.guests,
      });
    }
    return Promise.resolve({ sent: true });
  };

  return { triggerBookingEmail };
}
