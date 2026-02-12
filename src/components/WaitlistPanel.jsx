"use client";

import { Card, Table, Tag, Button, Space } from "antd";
import { useSelector, useDispatch } from "react-redux";
import {
  markWaitlistNotified,
  removeFromWaitlist,
  convertWaitlistToBooking,
} from "@/redux/bookingSlice";

const STATUS_COLORS = {
  waiting: "gold",
  notified: "blue",
  converted: "green",
};

export default function WaitlistPanel() {
  const waitlist = useSelector((state) => state.booking.waitlist);
  const dispatch = useDispatch();

  const columns = [
    {
      title: "Name",
      dataIndex: "contactName",
      key: "name",
    },
    {
      title: "Party",
      dataIndex: "partySize",
      key: "partySize",
      width: 80,
    },
    {
      title: "Date",
      dataIndex: "preferredDate",
      key: "preferredDate",
      width: 110,
    },
    {
      title: "Time range",
      key: "timeRange",
      width: 130,
      render: (_, r) => `${r.timeRangeStart} – ${r.timeRangeEnd}`,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (status) => (
        <Tag color={STATUS_COLORS[status] ?? "default"}>
          {String(status).toUpperCase()}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 200,
      render: (_, r) => (
        <Space size="small">
          {r.status === "waiting" && (
            <Button
              size="small"
              onClick={() => dispatch(markWaitlistNotified(r.id))}
            >
              Mark notified
            </Button>
          )}
          {r.status !== "converted" && (
            <Button
              size="small"
              onClick={() => dispatch(convertWaitlistToBooking(r.id))}
            >
              Mark converted
            </Button>
          )}
          <Button
            danger
            size="small"
            onClick={() => dispatch(removeFromWaitlist(r.id))}
          >
            Remove
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <Card title="Waitlist">
      <Table
        dataSource={waitlist}
        columns={columns}
        rowKey="id"
        size="small"
        pagination={{ pageSize: 8 }}
      />
    </Card>
  );
}

