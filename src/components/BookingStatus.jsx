"use client";

import { Tag, Button, Space, Card, Descriptions, Typography } from "antd";
import { useDispatch, useSelector } from "react-redux";
import {
  updateBookingStatus,
  cancelBooking,
  BOOKING_STATUS,
  resetBooking,
} from "../redux/bookingSlice";

const STATUS_CONFIG = {
  [BOOKING_STATUS.PENDING]: { color: "gold", text: "Pending" },
  [BOOKING_STATUS.CONFIRMED]: { color: "green", text: "Confirmed" },
  [BOOKING_STATUS.CANCELLED]: { color: "red", text: "Cancelled" },
};

export default function BookingStatus() {
  const dispatch = useDispatch();
  const bookingData = useSelector((state) => state.booking.bookingData);
  const bookingStatus = useSelector((state) => state.booking.bookingStatus);
  const submitPhase = useSelector((state) => state.booking.submitPhase);
  const error = useSelector((state) => state.booking.error);

  if (!bookingData && !submitPhase) return null;

  if (submitPhase === "confirming") {
    return (
      <Card title="Booking Details" style={{ marginTop: 24 }}>
        <Typography.Text type="secondary">Table held – confirming…</Typography.Text>
      </Card>
    );
  }

  if (!bookingData || !bookingStatus) return null;

  const config =
    STATUS_CONFIG[bookingStatus] || STATUS_CONFIG[BOOKING_STATUS.PENDING];

  const handleConfirm = () => {
    dispatch(updateBookingStatus({ status: BOOKING_STATUS.CONFIRMED }));
  };

  const handleCancel = () => {
    dispatch(cancelBooking());
  };

  const handleNewBooking = () => {
    dispatch(resetBooking());
  };

  const canConfirm = bookingStatus === BOOKING_STATUS.PENDING;
  const canCancel = bookingStatus !== BOOKING_STATUS.CANCELLED;

  const items = [
    ...(bookingData.tableNumber != null
      ? [{ key: "table", label: "Table", children: `Table ${bookingData.tableNumber}` }]
      : []),
    { key: "name", label: "Name", children: bookingData.customerName },
    {
      key: "datetime",
      label: "Date & Time",
      children: `${bookingData.dateLabel} at ${bookingData.timeLabel}`,
    },
    { key: "guests", label: "Guests", children: bookingData.guests },
    { key: "email", label: "Email", children: bookingData.email },
    { key: "phone", label: "Phone", children: bookingData.phone },
  ];

  return (
    <Card title="Booking Details" style={{ marginTop: 24 }}>
      <Descriptions column={1} size="small" items={items} />
      <Space style={{ marginTop: 16 }} wrap>
        <Typography.Text type="secondary">Status: </Typography.Text>
        <Tag color={config.color}>
          {submitPhase === "confirmed" && bookingStatus === BOOKING_STATUS.PENDING ? "Confirmed" : config.text}
        </Tag>
      </Space>
      {error && (
        <Typography.Text type="danger" style={{ display: "block", marginTop: 8 }}>
          {error}
        </Typography.Text>
      )}
      <Space wrap style={{ marginTop: 16 }}>
        {canConfirm && (
          <Button type="primary" onClick={handleConfirm}>
            Confirm
          </Button>
        )}
        {canCancel && (
          <Button danger onClick={handleCancel}>
            Cancel Booking
          </Button>
        )}
        <Button onClick={handleNewBooking}>New Booking</Button>
      </Space>
    </Card>
  );
}
