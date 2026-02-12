"use client";

import { Typography, Layout, Flex, Card, Button, Alert } from "antd";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import TableMap from "../../components/TableMap";
import BookingStatus from "../../components/BookingStatus";

const { Title, Paragraph } = Typography;
const { Content } = Layout;

export default function BookingPage() {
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

  const guestCount = selectedTables.reduce(
    (sum, t) => sum + (selectedSeatsByTable[t.id] || []).length,
    0
  );
  const seatsSelected =
    selectedTables.length > 0 && selectedSlot && guestCount > 0;

  return (
    <Layout style={{ minHeight: "100vh", background: "#f5f5f5" }}>
      <Content
        style={{
          maxWidth: 1000,
          margin: "0 auto",
          padding: "32px 16px 48px",
          minHeight: "100vh",
        }}
      >
        <Flex vertical align="center" gap={32} style={{ marginBottom: 24 }}>
          <Title level={2} style={{ margin: 0 }}>
            Table Booking
          </Title>
          <Paragraph
            type="secondary"
            style={{ margin: 0, maxWidth: 560, textAlign: "center" }}
          >
            Choose when you want to dine and see which tables are available.
            Click a table to book it.
          </Paragraph>
        </Flex>

        <div
          style={{
            background: "#fff",
            borderRadius: 12,
            padding: 32,
            boxShadow: "0 4px 20px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)",
            width: "100%",
          }}
        >
          <Flex vertical gap={24}>
            <div
              style={{
                background: "#fff",
                borderRadius: 8,
                padding: 24,
              }}
            >
              <Title level={5} style={{ marginBottom: 16 }}>
                When & which table?
              </Title>
              <TableMap />
            </div>

            {seatsSelected ? (
              <Card variant="borderless">
                <Flex vertical gap={16} align="flex-start">
                  <Paragraph type="secondary" style={{ margin: 0 }}>
                    {selectedTables.length === 1
                      ? `Table ${selectedTables[0].number}`
                      : `Tables ${selectedTables.map((t) => t.number).join(", ")}`}{" "}
                    · {guestCount} seat{guestCount === 1 ? "" : "s"} selected ·{" "}
                    {selectedSlot.date} at {selectedSlot.time}
                  </Paragraph>
                  <Button
                    type="primary"
                    size="large"
                    onClick={() => router.push("/booking/checkout")}
                  >
                    Continue to booking →
                  </Button>
                  <Paragraph type="secondary" style={{ margin: 0, fontSize: 12 }}>
                    You will enter your details and see the invoice on the next
                    page.
                  </Paragraph>
                </Flex>
              </Card>
            ) : (
              <Card variant="borderless">
                <Alert
                  title="Select date, time and seats"
                  description="Use the options above to choose a day and time, then click available tables and select your seats. When ready, a button will appear to continue to booking and payment."
                  type="info"
                  showIcon
                />
              </Card>
            )}

            <BookingStatus />
          </Flex>
        </div>
      </Content>
    </Layout>
  );
}
