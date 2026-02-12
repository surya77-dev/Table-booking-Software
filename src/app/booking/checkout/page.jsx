"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, Descriptions, Typography, Layout, Flex, Divider } from "antd";
import { useSelector } from "react-redux";
import Link from "next/link";
import BookingForm from "@/components/BookingForm";
import BookingStatus from "@/components/BookingStatus";

const { Title, Text } = Typography;
const { Content } = Layout;

export default function CheckoutPage() {
  const router = useRouter();
  const selectedTables = useSelector((state) =>
    state.booking.selectedTables?.length
      ? state.booking.selectedTables
      : state.booking.selectedTable
        ? [state.booking.selectedTable]
        : []
  );
  const selectedSlot = useSelector((state) => state.booking.selectedSlot);
  const selectedSeatsByTable = useSelector(
    (state) => state.booking.selectedSeatsByTable || {}
  );
  const bookingDurationMinutes = useSelector(
    (state) => state.booking.bookingDurationMinutes
  );

  const guestCount = selectedTables.reduce(
    (sum, t) => sum + (selectedSeatsByTable[t.id] || []).length,
    0
  );

  const hasValidSelection =
    selectedTables.length > 0 &&
    selectedSlot &&
    guestCount > 0;

  useEffect(() => {
    if (!hasValidSelection) {
      router.replace("/booking");
    }
  }, [hasValidSelection, router]);

  if (!hasValidSelection) {
    return (
      <Layout style={{ minHeight: "100vh", background: "#f5f5f5" }}>
        <Content style={{ padding: 48, textAlign: "center" }}>
          <Text type="secondary">Redirecting to booking…</Text>
        </Content>
      </Layout>
    );
  }

  const dateLabel = selectedSlot.date ?? "";
  const timeLabel = selectedSlot.time ?? "";
  const durationHours = (bookingDurationMinutes ?? 120) / 60;

  return (
    <Layout style={{ minHeight: "100vh", background: "#f5f5f5" }}>
      <Content
        style={{
          maxWidth: 900,
          margin: "0 auto",
          padding: "32px 16px 48px",
          minHeight: "100vh",
        }}
      >
        <Flex vertical gap={24}>
          <Flex align="center" justify="space-between" wrap="wrap" gap={16}>
            <Title level={2} style={{ margin: 0 }}>
              Complete your booking
            </Title>
            <Link href="/booking">← Back to table selection</Link>
          </Flex>

          <Card variant="borderless" title="Booking summary">
            <Descriptions
              column={{ xs: 1, sm: 2 }}
              size="small"
              items={[
                { key: "date", label: "Date", children: dateLabel },
                { key: "time", label: "Time", children: timeLabel },
                {
                  key: "duration",
                  label: "Duration",
                  children: `${durationHours} hour${durationHours !== 1 ? "s" : ""}`,
                },
                {
                  key: "tables",
                  label: "Tables",
                  children:
                    selectedTables.length === 1
                      ? selectedTables[0].number
                      : selectedTables.map((t) => t.number).join(", "),
                },
                {
                  key: "guests",
                  label: "Guests",
                  children: `${guestCount} seat${guestCount === 1 ? "" : "s"} selected`,
                },
              ]}
            />
          </Card>

          <Card variant="borderless" title="Invoice">
            <Flex vertical gap={8}>
              <Flex justify="space-between">
                <Text type="secondary">Table booking · {guestCount} guests</Text>
                <Text>—</Text>
              </Flex>
              <Flex justify="space-between">
                <Text type="secondary">Duration {durationHours}h</Text>
                <Text>—</Text>
              </Flex>
              <Divider style={{ margin: "8px 0" }} />
              <Flex justify="space-between">
                <Text strong>Total (mock)</Text>
                <Text strong>—</Text>
              </Flex>
              <Text type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
                Payment details will be collected at the venue or via a future
                integration. This is a placeholder for invoice/payment.
              </Text>
            </Flex>
          </Card>

          <Card variant="borderless" title="Your details">
            <BookingForm />
          </Card>

          <BookingStatus />
        </Flex>
      </Content>
    </Layout>
  );
}
