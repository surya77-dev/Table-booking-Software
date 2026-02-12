"use client";

import { Card, Form, Input, InputNumber, Button, Typography, Space } from "antd";
import { useDispatch } from "react-redux";
import { addToWaitlist } from "@/redux/bookingSlice";

const { Text } = Typography;

export default function WaitlistJoin({ dateStr, timeStr, durationMinutes }) {
  const dispatch = useDispatch();
  const [form] = Form.useForm();

  const handleFinish = (values) => {
    const { partySize, name, email, phone } = values;
    const [h, m] = (timeStr || "00:00").split(":").map(Number);
    const endMin = h * 60 + m + (durationMinutes || 120);
    const endH = String(Math.floor(endMin / 60) % 24).padStart(2, "0");
    const endM = String(endMin % 60).padStart(2, "0");

    dispatch(
      addToWaitlist({
        partySize,
        contactName: name,
        email,
        phone,
        preferredDate: dateStr,
        timeRangeStart: timeStr,
        timeRangeEnd: `${endH}:${endM}`,
      })
    );
    form.resetFields();
  };

  if (!dateStr || !timeStr) return null;

  return (
    <Card
      size="small"
      style={{ marginTop: 12 }}
      title="Join waitlist for this time"
    >
      <Text type="secondary" style={{ display: "block", marginBottom: 8, fontSize: 12 }}>
        No tables free for this slot. Leave your details and we&apos;ll contact you if a table opens.
      </Text>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        size="small"
      >
        <Space direction="vertical" style={{ width: "100%" }} size="small">
          <Form.Item
            name="partySize"
            label="Party size"
            rules={[{ required: true, message: "How many guests?" }]}
            initialValue={2}
          >
            <InputNumber min={1} max={12} style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item
            name="name"
            label="Name"
            rules={[{ required: true, message: "Please enter your name." }]}
          >
            <Input placeholder="Your name" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: "Please enter your email." },
              { type: "email", message: "Please enter a valid email." },
            ]}
          >
            <Input placeholder="you@example.com" />
          </Form.Item>
          <Form.Item name="phone" label="Phone">
            <Input placeholder="Optional contact number" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block>
              Join waitlist
            </Button>
          </Form.Item>
        </Space>
      </Form>
    </Card>
  );
}

