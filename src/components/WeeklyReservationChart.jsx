"use client";

import { Card, Typography } from "antd";
import { useMemo } from "react";
import { useSelector } from "react-redux";

const DAYS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

/** Mock weekly counts - in production from API */
function getMockWeeklyCounts() {
  return [12, 15, 18, 14, 28, 22, 20];
}

export default function WeeklyReservationChart() {
  const bookings = useSelector((state) => state.booking.bookings);

  const { percentage, dayCounts } = useMemo(() => {
    const counts = getMockWeeklyCounts();
    const max = Math.max(...counts, 1);
    return {
      percentage: 83,
      dayCounts: counts.map((value, i) => ({
        label: DAYS[i],
        value,
        pct: (value / max) * 100,
      })),
    };
  }, [bookings?.length]);

  return (
    <Card title="Reservation per Week" style={{ marginTop: 16 }}>
      <Typography.Text strong style={{ fontSize: 28 }}>
        {percentage}%
      </Typography.Text>
      <Typography.Text type="secondary" display="block" style={{ marginBottom: 16 }}>
        customers who make reservations within a week.
      </Typography.Text>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 80 }}>
        {DAYS.map((day, i) => (
          <div
            key={day}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 24,
                height: dayCounts[i] ? (dayCounts[i].pct / 100) * 64 : 4,
                minHeight: 4,
                background: "var(--ant-color-primary)",
                borderRadius: 4,
              }}
            />
            <Typography.Text type="secondary" style={{ fontSize: 11, marginTop: 4 }}>
              {day}
            </Typography.Text>
          </div>
        ))}
      </div>
    </Card>
  );
}
