"use client";

import {
  Button,
  Flex,
  InputNumber,
  Space,
  Typography,
  Select,
  TimePicker,
  DatePicker,
} from "antd";
import { ThunderboltOutlined } from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { useState, useEffect, useCallback } from "react";
import dayjs from "dayjs";
import { getBestAvailableSlots } from "@/utils/tableData";
import { setPartySize } from "@/redux/bookingSlice";
import {
  MIN_GUESTS,
  SLOT_INTERVAL_MINUTES,
  getUnavailableSlotsForDate,
  isSlotInPast,
} from "@/utils/slotValidation";

const { Text } = Typography;

const SLOT_INTERVAL = SLOT_INTERVAL_MINUTES;

const DATE_PRESETS = [
  { key: "today", label: "Today" },
  { key: "tomorrow", label: "Tomorrow" },
  { key: "dayAfter", label: "Day after" },
  { key: "custom", label: "Custom date…" },
];

const PERIODS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
  { key: "any", label: "Any time" },
  { key: "custom", label: "Custom time…" },
];

/** Start hour for each period (for syncing main view when search returns no slots) */
const PERIOD_START_HOUR = { breakfast: 7, lunch: 11, dinner: 18, any: 10, custom: 18 };

// Disallow picking dates before today
function disabledPastDate(current) {
  return current && current.isBefore(dayjs(), "day");
}

// For custom time pickers: disable past minutes for today and mock-unavailable slots
function getCustomDisabledTime(selectedDate) {
  const now = dayjs();
  const isToday = selectedDate && selectedDate.isSame(now, "day");
  const unavailable = getUnavailableSlotsForDate(selectedDate);

  return {
    disabledHours: () =>
      isToday ? Array.from({ length: now.hour() }, (_, i) => i) : [],
    disabledMinutes: (selectedHour) => {
      const minutes = [];
      if (isToday && selectedHour === now.hour()) {
        for (let m = 0; m < 60; m += SLOT_INTERVAL) {
          if (m < now.minute()) minutes.push(m);
        }
      }
      unavailable.forEach((timeStr) => {
        const [h, m] = timeStr.split(":").map(Number);
        if (h === selectedHour && m % SLOT_INTERVAL === 0) minutes.push(m);
      });
      return [...new Set(minutes)];
    },
  };
}

export default function BestAvailablePicker({ onSelectSlot }) {
  const dispatch = useDispatch();
  const bookings = useSelector((state) => state.booking.bookings);
  const bookingDurationMinutes = useSelector((state) => state.booking.bookingDurationMinutes);

  const [guests, setGuests] = useState(2);
  const [datePreset, setDatePreset] = useState("tomorrow");
  const [period, setPeriod] = useState("dinner");
  const [slots, setSlots] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const [customDate, setCustomDate] = useState(null);
  const [customStart, setCustomStart] = useState(dayjs("18:00", "HH:mm"));
  const [customEnd, setCustomEnd] = useState(dayjs("20:00", "HH:mm"));

  const handleGuestsChange = (v) => {
    const next = v ?? 1;
    setGuests(next);
    dispatch(setPartySize(next));
  };

  // Run search and optionally sync main view (recommendations + table grid)
  const runSearch = useCallback(
    (options = {}) => {
      const { syncWhenNoSlots = true } = options;
      const customDateStr =
        datePreset === "custom" && customDate ? customDate.format("YYYY-MM-DD") : undefined;
      const customStartHour =
        period === "custom" && customStart ? customStart.hour() : undefined;
      const customEndHour =
        period === "custom" && customEnd ? customEnd.hour() : undefined;

      let durationForSearch = bookingDurationMinutes;
      if (period === "custom" && customStart && customEnd) {
        const diff = customEnd.diff(customStart, "minute");
        if (diff > 0) durationForSearch = diff;
      }

      const list = getBestAvailableSlots(bookings, guests, durationForSearch, {
        datePreset,
        period,
        maxSlots: 6,
        customDateStr,
        customStartHour,
        customEndHour,
      }).map((slot) => ({
        ...slot,
        guestCount: guests,
        durationMinutes: durationForSearch,
      }));
      setSlots(list);
      setExpanded(true);

      if (typeof onSelectSlot !== "function") return;

      const startDay =
        datePreset === "custom" && customDateStr
          ? dayjs(customDateStr, "YYYY-MM-DD")
          : datePreset === "today"
            ? dayjs()
            : datePreset === "tomorrow"
              ? dayjs().add(1, "day")
              : dayjs().add(2, "day");
      const searchedDate = startDay;
      const searchedTime =
        period === "custom" && customStart
          ? customStart
          : dayjs(
              `${String(PERIOD_START_HOUR[period] ?? 18).padStart(2, "0")}:00`,
              "HH:mm"
            );

      // Only sync date/time (tables: []). Do not auto-select seats; user selects via recommendation click or manually.
      if (list.length > 0) {
        onSelectSlot({
          dateStr: list[0].dateStr,
          timeStr: list[0].timeStr,
          tables: [],
          guestCount: guests,
          durationMinutes: durationForSearch,
        });
      } else if (syncWhenNoSlots) {
        onSelectSlot({
          dateStr: searchedDate.format("YYYY-MM-DD"),
          timeStr: searchedTime.format("HH:mm"),
          tables: [],
          guestCount: guests,
          durationMinutes: durationForSearch,
        });
      }
    },
    [
      datePreset,
      period,
      customDate,
      customStart,
      customEnd,
      guests,
      bookings,
      bookingDurationMinutes,
      onSelectSlot,
    ]
  );

  const handleFind = () => {
    runSearch({ syncWhenNoSlots: true });
  };

  // When user selects a non-past day/period, instantly show recommendations and table grid
  useEffect(() => {
    if (datePreset === "custom" && !customDate) return;
    if (period === "custom" && (!customStart || !customEnd)) return;

    const startDay =
      datePreset === "custom" && customDate
        ? dayjs(customDate.format("YYYY-MM-DD"), "YYYY-MM-DD")
        : datePreset === "today"
          ? dayjs()
          : datePreset === "tomorrow"
            ? dayjs().add(1, "day")
            : dayjs().add(2, "day");
    const firstTime =
      period === "custom" && customStart
        ? customStart
        : dayjs(
            `${String(PERIOD_START_HOUR[period] ?? 18).padStart(2, "0")}:00`,
            "HH:mm"
          );
    if (isSlotInPast(startDay, firstTime)) return;

    let durationForSearch = bookingDurationMinutes;
    if (period === "custom" && customStart && customEnd) {
      const diff = customEnd.diff(customStart, "minute");
      if (diff <= 0) return;
      durationForSearch = diff;
    }

    const customDateStr =
      datePreset === "custom" && customDate ? customDate.format("YYYY-MM-DD") : undefined;
    const customStartHour =
      period === "custom" && customStart ? customStart.hour() : undefined;
    const customEndHour =
      period === "custom" && customEnd ? customEnd.hour() : undefined;

    const list = getBestAvailableSlots(bookings, guests, durationForSearch, {
      datePreset,
      period,
      maxSlots: 6,
      customDateStr,
      customStartHour,
      customEndHour,
    }).map((slot) => ({
      ...slot,
      guestCount: guests,
      durationMinutes: durationForSearch,
    }));
    setSlots(list);
    setExpanded(true);

    // Sync date/time and show table grid only; do not auto-select tables/seats.
    // Seats are selected only when user clicks a recommendation or selects manually.
    if (typeof onSelectSlot === "function") {
      const first = list[0];
      onSelectSlot({
        dateStr: first ? first.dateStr : startDay.format("YYYY-MM-DD"),
        timeStr: first ? first.timeStr : firstTime.format("HH:mm"),
        tables: [],
        guestCount: guests,
        durationMinutes: durationForSearch,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when user changes day/period, not when parent callback reference changes
  }, [
    datePreset,
    period,
    customDate,
    customStart,
    customEnd,
    guests,
    bookings,
    bookingDurationMinutes,
  ]);

  const handleSelectSlot = (slot) => {
    if (typeof onSelectSlot === "function") {
      onSelectSlot(slot);
    }
  };

  return (
    <Flex vertical gap={8} style={{ marginBottom: 16 }}>
      <Flex align="center" gap={8} wrap="wrap">
        <ThunderboltOutlined style={{ color: "#faad14" }} />
        <Text strong>Find me a table</Text>
      </Flex>
      <Space wrap align="end" size="middle">
        <Flex vertical gap={2}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Guests
          </Text>
          <InputNumber
            min={MIN_GUESTS}
            value={guests}
            onChange={handleGuestsChange}
            style={{ width: 120 }}
          />
        </Flex>

        <Flex vertical gap={2}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Day
          </Text>
          <Flex gap={8} align="center">
            <Select
              size="small"
              value={datePreset}
              style={{ width: 130 }}
              options={DATE_PRESETS.map((d) => ({ value: d.key, label: d.label }))}
              onChange={(v) => setDatePreset(v)}
            />
            {datePreset === "custom" && (
              <DatePicker
                size="small"
                value={customDate}
                onChange={setCustomDate}
                disabledDate={disabledPastDate}
                style={{ width: 140 }}
              />
            )}
          </Flex>
        </Flex>

        <Flex vertical gap={2}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Time of day
          </Text>
          <Flex gap={8} align="center">
            <Select
              size="small"
              value={period}
              style={{ width: 150 }}
              options={PERIODS.map((p) => ({ value: p.key, label: p.label }))}
              onChange={(v) => setPeriod(v)}
            />
            {period === "custom" && (
              <Space size="small">
                <TimePicker
                  size="small"
                  value={customStart}
                  onChange={setCustomStart}
                  format="HH:mm"
                  minuteStep={SLOT_INTERVAL}
                  disabledTime={() => getCustomDisabledTime(customDate)}
                />
                <TimePicker
                  size="small"
                  value={customEnd}
                  onChange={setCustomEnd}
                  format="HH:mm"
                  minuteStep={SLOT_INTERVAL}
                  disabledTime={() => getCustomDisabledTime(customDate)}
                />
              </Space>
            )}
          </Flex>
        </Flex>

        <Button type="primary" size="small" onClick={handleFind}>
          Search
        </Button>
      </Space>
      {expanded && slots.length > 0 && (
        <Flex vertical gap={4} style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Recommended options for your group:
          </Text>
          <Space wrap size="small">
            {slots.map((slot, i) => {
              const labelDate = dayjs(slot.dateStr).format("MMM D");
              // For large groups, show the first group combination (e.g. \"1C + 1D · 10 seats\")
              const primaryGroup = slot.groups && slot.groups.length > 0 ? slot.groups[0] : null;
              const labelText = primaryGroup
                ? `${labelDate} at ${slot.timeStr} – ${primaryGroup.label} · ${primaryGroup.totalSeats} seats`
                : `${labelDate} at ${slot.timeStr} (${slot.tables.length} table${slot.tables.length !== 1 ? "s" : ""})`;
              return (
                <Button
                  key={`${slot.dateStr}-${slot.timeStr}-${i}`}
                  size="small"
                  onClick={() => handleSelectSlot(slot)}
                >
                  {labelText}
                </Button>
              );
            })}
          </Space>
        </Flex>
      )}
      {expanded && slots.length === 0 && (
        <Text type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
          No slots found. Try another date or period, or join the waitlist below.
        </Text>
      )}
    </Flex>
  );
}
