"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import Link from "next/link";
import { clearTableSelection, setBookingError } from "@/redux/bookingSlice";
import { Card, Descriptions, Typography, Layout, Flex, Button, Space } from "antd";
import { CalendarOutlined, PlusOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { buildIcsForBooking, downloadIcs } from "@/utils/calendarExport";

const { Title, Text } = Typography;
const { Content } = Layout;

function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = String(timeStr).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatDuration(startTime, endTime) {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  const mins = end - start;
  if (mins <= 0) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (m === 0) return `${h} hour${h !== 1 ? "s" : ""}`;
  return `${h}h ${m}m`;
}

export default function ConfirmationPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const lastConfirmedGroupId = useSelector((state) => state.booking.lastConfirmedGroupId);
  const bookings = useSelector((state) => state.booking.bookings) || [];

  const groupBookings = lastConfirmedGroupId
    ? bookings.filter((b) => b.groupId === lastConfirmedGroupId)
    : [];

  const first = groupBookings[0];
  const hasBooking = groupBookings.length > 0 && first;

  useEffect(() => {
    if (!lastConfirmedGroupId || !hasBooking) {
      router.replace("/booking");
      return;
    }
    // Clear selection and error so "New booking" and other pages start clean
    dispatch(clearTableSelection());
    dispatch(setBookingError(null));
  }, [lastConfirmedGroupId, hasBooking, router, dispatch]);

  const handleAddToCalendar = () => {
    if (!first) return;
    const tablesLabel = groupBookings.map((b) => b.tableNumber ?? b.tableId).join(", ");
    const guestCount = groupBookings.reduce((sum, b) => sum + (b.guests || 0), 0);
    const icsContent = buildIcsForBooking({
      date: first.date || first.dateLabel,
      startTime: first.startTime || first.timeLabel,
      endTime: first.endTime,
      tablesLabel,
      guestCount,
    });
    if (icsContent) {
      const ref = (lastConfirmedGroupId || "").slice(-8);
      downloadIcs(icsContent, `booking-${ref}.ics`);
    }
  };

  if (!hasBooking) {
    return (
      <Layout style={{ minHeight: "100vh", background: "#f5f5f5" }}>
        <Content style={{ padding: 48, textAlign: "center" }}>
          <Text type="secondary">Redirecting to booking…</Text>
        </Content>
      </Layout>
    );
  }

  const dateLabel = first.date || first.dateLabel || "—";
  const timeLabel = first.startTime || first.timeLabel || "—";
  const durationStr = formatDuration(first.startTime || first.timeLabel, first.endTime);
  const tablesLabel = groupBookings.map((b) => `Table ${b.tableNumber ?? b.tableId}`).join(", ");
  const totalGuests = groupBookings.reduce((sum, b) => sum + (b.guests || 0), 0);
  const bookingReference = lastConfirmedGroupId
    ? `BR-${String(lastConfirmedGroupId).slice(-8)}`
    : "—";

  return (
    <Layout style={{ minHeight: "100vh", background: "#f5f5f5" }}>
      <Content
        style={{
          maxWidth: 640,
          margin: "0 auto",
          padding: "32px 16px 48px",
          minHeight: "100vh",
        }}
      >
        <Flex vertical gap={24}>
          <Title level={2} style={{ margin: 0, color: "#52c41a" }}>
            Booking confirmed
          </Title>
          <Text type="secondary">
            Your table reservation has been confirmed. Details are below.
          </Text>

          <Card variant="borderless" title="Booking details">
            <Descriptions
              column={1}
              size="small"
              items={[
                { key: "ref", label: "Booking reference", children: bookingReference },
                { key: "date", label: "Date", children: dateLabel },
                { key: "time", label: "Time", children: timeLabel },
                { key: "duration", label: "Duration", children: durationStr },
                { key: "tables", label: "Tables", children: tablesLabel },
                { key: "seats", label: "Seats / guests", children: `${totalGuests} guest${totalGuests !== 1 ? "s" : ""}` },
                { key: "name", label: "Contact name", children: first.customerName ?? "—" },
                { key: "email", label: "Email", children: first.email ?? "—" },
                { key: "phone", label: "Phone", children: first.phone ?? "—" },
              ]}
            />
          </Card>

          <Card variant="borderless" title="Actions">
            <Space wrap>
              <Button
                type="default"
                icon={<CalendarOutlined />}
                onClick={handleAddToCalendar}
              >
                Add to calendar
              </Button>
              <Link href="/booking">
                <Button type="primary" icon={<PlusOutlined />}>
                  New booking
                </Button>
              </Link>
              <Link href="/booking/my-bookings">
                <Button icon={<UnorderedListOutlined />}>
                  View / modify
                </Button>
              </Link>
            </Space>
          </Card>
        </Flex>
      </Content>
    </Layout>
  );
}
