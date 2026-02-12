"use client";

import { Layout, Typography, Card, Empty, Button } from "antd";
import Link from "next/link";

const { Content } = Layout;
const { Title, Text } = Typography;

export default function MyBookingsPage() {
  return (
    <Layout style={{ minHeight: "100vh", background: "#f5f5f5" }}>
      <Content
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "32px 16px 48px",
          minHeight: "100vh",
        }}
      >
        <Title level={2} style={{ marginBottom: 8 }}>
          My bookings
        </Title>
        <Text type="secondary" style={{ display: "block", marginBottom: 24 }}>
          View and manage your table reservations. (This page is a placeholder for a future &quot;my bookings&quot; feature.)
        </Text>
        <Card>
          <Empty
            description="No booking history to show yet. Create a booking to see it here."
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Link href="/booking">
              <Button type="primary">New booking</Button>
            </Link>
          </Empty>
        </Card>
      </Content>
    </Layout>
  );
}
