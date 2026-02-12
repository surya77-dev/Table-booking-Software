"use client";

import { Card, Descriptions, Button, Space, Typography, InputNumber } from "antd";
import { useDispatch, useSelector } from "react-redux";
import {
  setSelectedReservation,
  freeTableEarly,
  freeSeats,
  checkIn,
} from "@/redux/bookingSlice";
import { getTableById } from "@/utils/tableData";
import { useState } from "react";

const STATUS_COLORS = {
  pending: "default",
  confirmed: "blue",
  checked_in: "orange",
  vacated: "default",
  vacated_early: "green",
  cancelled: "red",
};

export default function ReservationDetailPanel() {
  const dispatch = useDispatch();
  const selectedReservation = useSelector(
    (state) => state.booking.selectedReservation
  );
  const bookings = useSelector((state) => state.booking.bookings);
  const [freeCount, setFreeCount] = useState(1);

  const booking = selectedReservation?.id
    ? bookings.find((b) => b.id === selectedReservation.id) || selectedReservation
    : selectedReservation;

  if (!selectedReservation) {
    return (
      <Card title="Reservation Details">
        <Typography.Text type="secondary">
          Select a table or a reservation from the list to view details.
        </Typography.Text>
      </Card>
    );
  }

  if (!selectedReservation.id) {
    const table = getTableById(selectedReservation.tableId);
    return (
      <Card
        title="Reservation Details"
        extra={
          <Button type="link" size="small" onClick={() => dispatch(setSelectedReservation(null))}>
            Close
          </Button>
        }
      >
        <Typography.Text type="secondary">
          No booking at this time for table {table?.number ?? selectedReservation.tableId}.
        </Typography.Text>
      </Card>
    );
  }

  const table = getTableById(booking.tableId);
  const canFreeTable = ["confirmed", "checked_in"].includes(booking.status);
  const canFreeSeats =
    canFreeTable && (booking.occupiedSeats ?? booking.guests ?? 0) > 0;
  const canCheckIn = booking.status === "confirmed";

  const items = [
    { key: "customer", label: "Customer", children: booking.customerName },
    { key: "id", label: "Reservation ID", children: `#${booking.id}` },
    { key: "date", label: "Date", children: booking.date },
    {
      key: "time",
      label: "Start – End",
      children: `${booking.startTime} – ${booking.endTime}`,
    },
    { key: "table", label: "Table", children: table?.number ?? booking.tableId },
    {
      key: "party",
      label: "Party",
      children: `${booking.guests} guests · ${booking.occupiedSeats ?? booking.guests}/${table?.capacity ?? "-"} seats`,
    },
    { key: "contact", label: "Contact", children: booking.phone },
    {
      key: "status",
      label: "Status",
      children: booking.status.replace("_", " "),
    },
  ];

  return (
    <Card
      title="Reservation Details"
      extra={
        <Button type="link" size="small" onClick={() => dispatch(setSelectedReservation(null))}>
          Close
        </Button>
      }
    >
      <Descriptions column={1} size="small" items={items} />
      <Space direction="vertical" style={{ width: "100%", marginTop: 16 }} wrap>
        {canCheckIn && (
          <Button
            type="default"
            onClick={() => dispatch(checkIn(booking.id))}
          >
            Check-in
          </Button>
        )}
        {canFreeSeats && (
          <Space wrap>
            <InputNumber
              min={1}
              max={booking.occupiedSeats ?? booking.guests}
              value={freeCount}
              onChange={setFreeCount}
              style={{ width: 64 }}
            />
            <Button
              onClick={() =>
                dispatch(freeSeats({ bookingId: booking.id, count: freeCount }))
              }
            >
              Free {freeCount} seat{freeCount > 1 ? "s" : ""}
            </Button>
          </Space>
        )}
        {canFreeTable && (
          <Button
            type="primary"
            danger
            onClick={() => dispatch(freeTableEarly(booking.id))}
          >
            Free table now
          </Button>
        )}
      </Space>
    </Card>
  );
}
