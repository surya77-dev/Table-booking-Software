"use client";

import {
  Form,
  Input,
  InputNumber,
  Button,
  Alert,
  Typography,
  Space,
  Flex,
} from "antd";
import { useDispatch, useSelector } from "react-redux";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);
import {
  validateSlot,
  validateGuestCount,
  MIN_GUESTS,
} from "../utils/slotValidation";
import {
  createBooking,
  setBookingError,
  clearTableSelection,
  setSubmitPhase,
} from "../redux/bookingSlice";
import { submitBooking } from "../services/bookingService";
import { useEmailTrigger } from "../hooks/useEmailTrigger";

const layout = {
  labelCol: { span: 24 },
  wrapperCol: { span: 24 },
};

export default function BookingForm() {
  const dispatch = useDispatch();
  const { triggerBookingEmail } = useEmailTrigger();
  const selectedTable = useSelector((state) => state.booking.selectedTable);
  const selectedTables = useSelector(
    (state) => state.booking.selectedTables && state.booking.selectedTables.length
      ? state.booking.selectedTables
      : selectedTable
        ? [selectedTable]
        : []
  );
  const selectedSlot = useSelector((state) => state.booking.selectedSlot);
  const selectedSeatsByTable = useSelector(
    (state) => state.booking.selectedSeatsByTable || {}
  );
  const bookingDurationMinutes = useSelector((state) => state.booking.bookingDurationMinutes);

  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  // Total seats selected across all tables
  const guestCount = selectedTables.reduce(
    (sum, t) => sum + ((selectedSeatsByTable[t.id] || []).length),
    0
  );

  useEffect(() => {
    if (selectedTables.length && guestCount > 0) {
      form.setFieldValue("guests", guestCount);
    }
  }, [selectedTables, guestCount, form]);

  const onFinish = async (values) => {
    const dateObj = selectedSlot?.date ? dayjs(selectedSlot.date) : null;
    const timeObj = selectedSlot?.time
      ? dayjs(selectedSlot.time, "HH:mm")
      : null;
    const result = validateSlot(dateObj, timeObj);
    if (!result.valid) {
      dispatch(setBookingError(result.message));
      return;
    }

    const guests = guestCount || values.guests;
    const guestCheck = validateGuestCount(guests);
    if (!guestCheck.valid) {
      form.setFields([{ name: "guests", errors: [guestCheck.message] }]);
      return;
    }
    // seat indices are defined per-table; we no longer enforce a single-table capacity check here

    setSubmitting(true);
    dispatch(setBookingError(null));
    dispatch(setSubmitPhase("confirming"));

    const dateLabel = selectedSlot?.date ?? "";
    const startTime = selectedSlot?.time ?? "";
    const durationMin = bookingDurationMinutes ?? 120;
    const [startH, startM] = (startTime || "00:00").split(":").map(Number);
    const endMin = startH * 60 + startM + durationMin;
    const endTime = `${String(Math.floor(endMin / 60) % 24).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;

    try {
      const groupId = `group-${Date.now()}`;

      // Create one booking per selected table, sharing customer + slot info
      for (const table of selectedTables) {
        const seatIndices = selectedSeatsByTable[table.id] || [];
        const guestsForTable = seatIndices.length || guests;

        const payload = {
          groupId,
          tableId: table.id,
          tableNumber: table.number,
          date: dateLabel,
          startTime,
          endTime,
          customerName: values.customerName,
          email: values.email,
          phone: values.phone,
          status: "confirmed",
          guests: guestsForTable,
          occupiedSeats: guestsForTable,
          seatIndices,
          checkedInAt: null,
          vacatedAt: null,
          dateLabel,
          timeLabel: startTime,
        };

        const response = await submitBooking(payload);
        if (response.success && response.data) {
          dispatch(createBooking(response.data));
        } else {
          dispatch(
            setBookingError(response.error || "Booking failed. Please try again.")
          );
          dispatch(setSubmitPhase(null));
          setSubmitting(false);
          return;
        }
      }

      // Redirect first; do not clear selection here or checkout will redirect to /booking
      router.push("/booking/confirmation");
      dispatch(setBookingError(null));
      try {
        await triggerBookingEmail({
          email: values.email,
          customerName: values.customerName,
          date: dateLabel,
          time: startTime,
          guests,
        });
        form.resetFields();
      } catch (_) {
        // Ignore; booking already succeeded
      }
    } catch (err) {
      dispatch(setBookingError("Something went wrong. Please try again."));
      dispatch(setSubmitPhase(null));
    } finally {
      setSubmitting(false);
    }
  };

  if (!selectedTables.length || !selectedSlot) {
    return (
      <Alert
        title={
          <>
            Select <strong>date</strong> and <strong>time</strong> above, then
            click an <strong>available table</strong> to continue.
          </>
        }
        type="info"
        showIcon
      />
    );
  }

  const seatsSelected = guestCount > 0;

  return (
    <Flex vertical gap="middle">
      <Typography.Text type="secondary">
        {selectedTables.length === 1
          ? `Table ${selectedTables[0].number}`
          : `Tables ${selectedTables.map((t) => t.number).join(", ")}`}{" "}
        · {guestCount || 0} seat{guestCount === 1 ? "" : "s"} selected ·{" "}
        {selectedSlot.date} at {selectedSlot.time}
      </Typography.Text>
      {!seatsSelected && (
        <Alert
          title="Select seats above"
          description="Click on the available (grey) seats in the table map to choose your seats, then fill the form."
          type="info"
          showIcon
          style={{ marginBottom: 8 }}
        />
      )}
      <Form
        form={form}
        {...layout}
        onFinish={onFinish}
        disabled={submitting || !seatsSelected}
        initialValues={{ guests: 1 }}
        style={{ maxWidth: 420 }}
      >
        <Form.Item
          name="guests"
          label="Number of Guests"
          rules={[
            { required: true, message: "Please select at least one seat above." },
            {
              type: "number",
              min: MIN_GUESTS,
              message: "Please select at least one seat above.",
            },
          ]}
        >
          <InputNumber
            min={MIN_GUESTS}
            placeholder={seatsSelected ? `${guestCount} selected` : `Select seats above`}
            style={{ width: "100%", maxWidth: 120 }}
            readOnly
            disabled
          />
        </Form.Item>

        <Form.Item
          name="customerName"
          label="Customer Name"
          rules={[{ required: true, message: "Please enter your name." }]}
        >
          <Input placeholder="Your full name" />
        </Form.Item>

        <Form.Item
          name="email"
          label="Email Address"
          rules={[
            { required: true, message: "Please enter your email." },
            { type: "email", message: "Please enter a valid email." },
          ]}
        >
          <Input type="email" placeholder="you@example.com" />
        </Form.Item>

        <Form.Item
          name="phone"
          label="Phone Number"
          rules={[
            { required: true, message: "Please enter your phone number." },
          ]}
        >
          <Input placeholder="e.g. +1 234 567 8900" />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            size="large"
          >
            {submitting ? "Submitting…" : "Confirm booking"}
          </Button>
        </Form.Item>
      </Form>
    </Flex>
  );
}
