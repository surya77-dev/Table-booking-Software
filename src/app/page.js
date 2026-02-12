"use client";

import { useRouter } from "next/navigation";
import { Typography, Button, Flex } from "antd";

const { Title, Paragraph } = Typography;

export default function Home() {
  const router = useRouter();
  return (
    <Flex
      vertical
      align="center"
      justify="center"
      style={{
        minHeight: "100vh",
        padding: 48,
        maxWidth: 800,
        margin: "0 auto",
      }}
    >
      <Title level={1} style={{ marginBottom: 16 }}>
        Table Booking System
      </Title>
      <Paragraph
        type="secondary"
        style={{ marginBottom: 32, maxWidth: 440, fontSize: 18 }}
      >
        Reserve your table quickly and easily. Choose your date, time, and
        number of guests.
      </Paragraph>
      <Flex gap="middle">
        <Button
          type="primary"
          size="large"
          onClick={() => router.push("/booking")}
        >
          Book a Table
        </Button>
        <Button size="large" onClick={() => router.push("/manage")}>
          Staff / Manage
        </Button>
      </Flex>
    </Flex>
  );
}
