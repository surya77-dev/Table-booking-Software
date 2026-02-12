"use client";

import { Table, Tag } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { setSelectedReservation } from "@/redux/bookingSlice";
import { getTableById } from "@/utils/tableData";

const STATUS_COLORS = {
  pending: "default",
  confirmed: "blue",
  checked_in: "orange",
  vacated: "default",
  vacated_early: "green",
  cancelled: "red",
};

export default function ReservationList() {
  const dispatch = useDispatch();
  const bookings = useSelector((state) => state.booking.bookings);

  const columns = [
    { title: "ID", dataIndex: "id", key: "id", width: 100, render: (id) => `#${id?.slice(-6)}` },
    { title: "Customer", dataIndex: "customerName", key: "customerName" },
    { title: "Date", dataIndex: "date", key: "date", width: 110 },
    {
      title: "Time",
      key: "time",
      width: 120,
      render: (_, r) => `${r.startTime} – ${r.endTime}`,
    },
    {
      title: "Table",
      key: "table",
      width: 80,
      render: (_, r) => getTableById(r.tableId)?.number ?? r.tableId,
    },
    {
      title: "Seats",
      key: "seats",
      width: 80,
      render: (_, r) => `${r.occupiedSeats ?? r.guests}/${r.guests}`,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 110,
      render: (status) => (
        <Tag color={STATUS_COLORS[status] ?? "default"}>
          {String(status).replace("_", " ")}
        </Tag>
      ),
    },
  ];

  return (
    <Table
      dataSource={bookings}
      rowKey="id"
      columns={columns}
      size="small"
      pagination={{ pageSize: 10 }}
      onRow={(record) => ({
        onClick: () => dispatch(setSelectedReservation(record)),
        style: { cursor: "pointer" },
      })}
    />
  );
}
