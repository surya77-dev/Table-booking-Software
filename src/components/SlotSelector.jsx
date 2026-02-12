"use client";

import { DatePicker, TimePicker, Space, Flex, Typography } from "antd";
import dayjs from "dayjs";
import { getUnavailableSlotsForDate } from "../utils/slotValidation";

const SLOT_INTERVAL_MINUTES = 30;

/**
 * Disables time options: past times for today, and mock-unavailable slots.
 */
function getDisabledTime(selectedDate) {
  const now = dayjs();
  const isToday = selectedDate && selectedDate.isSame(now, "day");
  const unavailableTimes = getUnavailableSlotsForDate(selectedDate);

  const disabledHours = () => {
    const hours = [];
    if (isToday) {
      for (let h = 0; h < now.hour(); h++) hours.push(h);
    }
    return hours;
  };

  const disabledMinutes = (selectedHour) => {
    const minutes = [];
    if (isToday && selectedHour === now.hour()) {
      const currentMin = now.minute();
      for (let m = 0; m < 60; m += SLOT_INTERVAL_MINUTES) {
        if (m < currentMin) minutes.push(m);
      }
    }
    unavailableTimes.forEach((timeStr) => {
      const [h, m] = timeStr.split(":").map(Number);
      if (h === selectedHour && m % SLOT_INTERVAL_MINUTES === 0) {
        minutes.push(m);
      }
    });
    return [...new Set(minutes)];
  };

  return { disabledHours, disabledMinutes };
}

function disabledDate(current) {
  return current && current.isBefore(dayjs(), "day");
}

export default function SlotSelector({
  value = {},
  onChange,
  errors = {},
  disabled,
}) {
  const { date, time } = value;

  const handleDateChange = (newDate) => {
    onChange?.({ date: newDate, time: time ?? null });
  };

  const handleTimeChange = (newTime) => {
    onChange?.({ date: date ?? null, time: newTime });
  };

  return (
    <Space wrap size="middle">
      <Flex vertical gap={4}>
        <Typography.Text strong>Booking Date</Typography.Text>
        <DatePicker
          value={date || null}
          onChange={handleDateChange}
          disabledDate={disabledDate}
          disabled={disabled}
          format="YYYY-MM-DD"
          placeholder="Select date"
          status={errors.date ? "error" : undefined}
          style={{ minWidth: 160 }}
        />
        {errors.date && (
          <Typography.Text type="danger" style={{ fontSize: 12 }}>
            {errors.date}
          </Typography.Text>
        )}
      </Flex>
      <Flex vertical gap={4}>
        <Typography.Text strong>Booking Time</Typography.Text>
        <TimePicker
          value={time || null}
          onChange={handleTimeChange}
          minuteStep={SLOT_INTERVAL_MINUTES}
          format="HH:mm"
          placeholder="Select time (30-min slots)"
          disabled={disabled || !date}
          disabledTime={() => getDisabledTime(date)}
          hideDisabledOptions
          status={errors.time ? "error" : undefined}
          style={{ minWidth: 160 }}
        />
        {errors.time && (
          <Typography.Text type="danger" style={{ fontSize: 12 }}>
            {errors.time}
          </Typography.Text>
        )}
      </Flex>
    </Space>
  );
}
