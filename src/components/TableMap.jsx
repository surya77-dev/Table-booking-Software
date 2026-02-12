"use client";

import {
  Typography,
  Space,
  Row,
  Col,
  Flex,
  Alert,
  Skeleton,
  Button,
} from "antd";
import theme from "antd/es/theme";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);
import { useDispatch, useSelector } from "react-redux";
import { useState, useEffect } from "react";
import { getUnavailableSlotsForDate } from "../utils/slotValidation";
import {
  TABLES,
  getTableAvailability,
  getTableAvailabilityForWindow,
  getTableById,
  getNextFreeSlot,
  getAlternativeSuggestions,
  DURATION_OPTIONS,
} from "../utils/tableData";
import { setTableSelection, toggleTableSelection, setSelectedSeatsForTable, clearTableSelection, setBookingDuration } from "../redux/bookingSlice";
import { validateSlot, getDefaultSlot } from "../utils/slotValidation";
import TableVisual from "./TableVisual";
import BestAvailablePicker from "./BestAvailablePicker";
import WaitlistJoin from "./WaitlistJoin";

const { Text } = Typography;
const SLOT_INTERVAL = 30;

function disabledDate(current) {
  return current && current.isBefore(dayjs(), "day");
}

function getDisabledTime(selectedDate) {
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

export default function TableMap() {
  const { token } = theme.useToken();
  const dispatch = useDispatch();
  const bookings = useSelector((state) => state.booking.bookings);
  const selectedTable = useSelector((state) => state.booking.selectedTable);
  const selectedSlot = useSelector((state) => state.booking.selectedSlot);
  const selectedTables = useSelector((state) => state.booking.selectedTables);
  const selectedSeatsByTable = useSelector((state) => state.booking.selectedSeatsByTable || {});
  const bookingDurationMinutes = useSelector((state) => state.booking.bookingDurationMinutes);
  const partySize = useSelector((state) => state.booking.partySize);

  const defaultSlot = getDefaultSlot();
  const [date, setDate] = useState(() =>
    selectedSlot?.date ? dayjs(selectedSlot.date) : defaultSlot.date
  );
  const [time, setTime] = useState(() =>
    selectedSlot?.time ? dayjs(selectedSlot.time, "HH:mm") : defaultSlot.time
  );
  const [loading, setLoading] = useState(false);
  const [showCustomSlot, setShowCustomSlot] = useState(false);

  const slotValidation = validateSlot(date, time);
  const slotValid = slotValidation.valid;
  const timeStr = time?.format?.("HH:mm");
  const dateStr = date?.format?.("YYYY-MM-DD");
  const endMin = timeStr ? (() => {
    const [h, m] = timeStr.split(":").map(Number);
    return h * 60 + m + bookingDurationMinutes;
  })() : 0;
  const endTimeStr = endMin > 0 ? `${String(Math.floor(endMin / 60) % 24).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}` : null;

  const availability = slotValid && dateStr && timeStr && endTimeStr
    ? getTableAvailabilityForWindow(bookings, dateStr, timeStr, endTimeStr)
    : getTableAvailability(bookings, date, time);
  const isAvailable = (tableId) => (availability[tableId]?.availableSeats ?? 0) > 0;
  const availableCount = TABLES.filter((t) => isAvailable(t.id)).length;

  const nextFreeSlot = slotValid && dateStr && timeStr && availableCount === 0
    ? (() => {
        for (const t of TABLES) {
          const next = getNextFreeSlot(bookings, t.id, dateStr, timeStr, bookingDurationMinutes);
          if (next) return next;
        }
        return null;
      })()
    : null;

  const alternatives = slotValid && dateStr && timeStr && availableCount === 0
    ? getAlternativeSuggestions(bookings, dateStr, timeStr, 2, bookingDurationMinutes)
    : null;

  useEffect(() => {
    if (!slotValid) return;
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, [dateStr, timeStr, bookingDurationMinutes, slotValid]);

  const handleBestAvailableSelect = (slot) => {
    if (!slot || !slot.dateStr || !slot.timeStr) return;
    const d = slot.dateStr;
    const t = slot.timeStr;

    // If recommendation carries a specific duration, sync it to global state
    const recommendedDuration = slot.durationMinutes;
    if (recommendedDuration && recommendedDuration > 0) {
      dispatch(setBookingDuration(recommendedDuration));
    }

    const newDate = dayjs(d);
    const newTime = dayjs(t, "HH:mm");
    setDate(newDate);
    setTime(newTime);

    // Reset any previous selection
    dispatch(clearTableSelection());

    const recommendedTables = slot.tables || [];
    if (!recommendedTables.length) return;

    // Determine how many seats to pre-select
    let remaining = partySize || slot.guestCount || 0;
    if (!remaining && slot.groups && slot.groups[0]) {
      remaining = slot.groups[0].totalSeats;
    }
    if (!remaining) return;

    // Compute availability for this recommended window
    const [startH, startM] = t.split(":").map(Number);
    const startMin = startH * 60 + startM;
    const durationForWindow = recommendedDuration && recommendedDuration > 0
      ? recommendedDuration
      : bookingDurationMinutes;
    const endMin = startMin + durationForWindow;
    const endStr = `${String(Math.floor(endMin / 60) % 24).padStart(2, "0")}:${String(
      endMin % 60
    ).padStart(2, "0")}`;
    const windowAvailability = getTableAvailabilityForWindow(bookings, d, t, endStr);

    // Select tables and seats in order of the recommendation
    recommendedTables.forEach((table, index) => {
      if (remaining <= 0) return;
      const av = windowAvailability[table.id];
      if (!av || !av.availableSeatIndices || av.availableSeatIndices.length === 0) {
        return;
      }

      const tableSeatCount = Math.min(av.availableSeatIndices.length, remaining);
      const seatsForTable = av.availableSeatIndices
        .slice(0, tableSeatCount)
        .sort((a, b) => a - b);

      if (!seatsForTable.length) return;

      if (index === 0) {
        // Anchor selection to the first recommended table
        dispatch(
          setTableSelection({
            table,
            slot: {
              date: d,
              time: t,
            },
          })
        );
      } else {
        dispatch(toggleTableSelection(table));
      }

      dispatch(
        setSelectedSeatsForTable({
          tableId: table.id,
          seats: seatsForTable,
        })
      );

      remaining -= seatsForTable.length;
    });
  };

  const handleDateChange = (newDate) => {
    setDate(newDate);
    setTime(null);
    dispatch(clearTableSelection());
  };

  const handleTimeChange = (newTime) => {
    setTime(newTime);
    dispatch(clearTableSelection());
  };

  const handleTableClick = (table) => {
    if (!isAvailable(table.id) || !date || !time) return;
    const dateStrLocal = date.format("YYYY-MM-DD");
    const timeStrLocal = time.format("HH:mm");
    const sameSlot =
      selectedSlot &&
      selectedSlot.date === dateStrLocal &&
      selectedSlot.time === timeStrLocal;

    const fullTable = getTableById(table.id);

    if (!sameSlot || !selectedSlot) {
      // First selection or slot change: start a new selection anchored to this slot
      dispatch(
        setTableSelection({
          table: fullTable,
          slot: {
            date: dateStrLocal,
            time: timeStrLocal,
          },
        })
      );
    } else {
      // Same slot: toggle table in multi-table selection
      dispatch(toggleTableSelection(fullTable));
    }
  };

  const handleSeatClick = (tableId, index) => {
    const info = availability[tableId];
    const available = info?.availableSeatIndices ?? [];
    if (!available.includes(index)) return;
    const current = selectedSeatsByTable[tableId] || [];
    const totalSelected = Object.values(selectedSeatsByTable).reduce(
      (sum, arr) => sum + arr.length,
      0
    );
    // Enforce partySize cap: do not allow selecting more seats than requested
    if (partySize && !current.includes(index) && totalSelected >= partySize) {
      return;
    }
    const next = current.includes(index)
      ? current.filter((i) => i !== index)
      : [...current, index].sort((a, b) => a - b);
    dispatch(setSelectedSeatsForTable({ tableId, seats: next }));
  };

  return (
    <Flex vertical gap={token.marginMD}>
      <BestAvailablePicker onSelectSlot={handleBestAvailableSelect} />

      {slotValid && nextFreeSlot && availableCount === 0 && (
        <Alert
          type="info"
          showIcon
          title={`No tables free for ${bookingDurationMinutes / 60}h at this time. Next slot free at ${nextFreeSlot}.`}
        />
      )}

      {slotValid && alternatives && (alternatives.sameTimeBiggerTable?.length > 0 || alternatives.otherTimes?.length > 0) && (
        <Alert
          type="info"
          showIcon
          title="Alternatives"
          description={
            <Flex vertical gap={4}>
              {alternatives.sameTimeBiggerTable?.length > 0 && (
                <Text>Same time: try a larger table (e.g. 6-seater with 2 seats free).</Text>
              )}
              {alternatives.otherTimes?.length > 0 && (
                <Space wrap size="small">
                  <Text>Or try:</Text>
                  {alternatives.otherTimes.slice(0, 3).map((o) => (
                    <Button
                      key={o.timeStr}
                      size="small"
                      onClick={() => {
                        setTime(dayjs(o.timeStr, "HH:mm"));
                        dispatch(clearTableSelection());
                      }}
                    >
                      {o.timeStr} ({o.tables.length} tables)
                    </Button>
                  ))}
                </Space>
              )}
            </Flex>
          }
        />
      )}

      {slotValid && availableCount === 0 && dateStr && timeStr && (
        <WaitlistJoin
          dateStr={dateStr}
          timeStr={timeStr}
          durationMinutes={bookingDurationMinutes}
        />
      )}

      {slotValid ? (
        <>
          {loading ? (
            <Skeleton active paragraph={{ rows: 6 }} />
          ) : availableCount === 0 ? (
            // When there are no available tables, don't render the grid to avoid
            // suggesting that something can still be booked for this time.
            <Text type="secondary">
              No tables are available for this time. Please try another time or use the waitlist above.
            </Text>
          ) : (
            <>
          <Text type="secondary">
            <strong>{availableCount}</strong> of <strong>{TABLES.length}</strong> tables available for this time
            {bookingDurationMinutes !== 120 && ` (${bookingDurationMinutes / 60}h)`}.
          </Text>
          <Row gutter={[12, 12]}>
            {TABLES.map((table) => {
              const statusInfo = availability[table.id];
              const available = isAvailable(table.id);
              const availableAt = statusInfo?.availableAt ?? null;
              const isSelected = (selectedTables || []).some((t) => t.id === table.id);

              const wrapperStyle = {
                cursor: available ? "pointer" : "not-allowed",
                transition: "transform 0.2s ease, box-shadow 0.2s ease",
                overflow: "visible",
                position: "relative",
                padding: token.paddingMD,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: token.marginSM,
                borderRadius: 8,
                outline: "none",
                boxShadow: available && isSelected ? `0 0 0 2px ${token.colorPrimary}` : "none",
                ...(!available ? { opacity: 0.9 } : {}),
              };

              return (
                <Col xs={12} sm={8} md={6} key={table.id}>
                  <div
                    style={wrapperStyle}
                    onMouseEnter={(e) => {
                      if (available && !isSelected) {
                        e.currentTarget.style.transform = "scale(1.03)";
                        e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,0,0,0.12)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (available && !isSelected) {
                        e.currentTarget.style.transform = "scale(1)";
                        e.currentTarget.style.boxShadow = "none";
                      }
                    }}
                    onClick={() => !isSelected && available && handleTableClick(table)}
                  >
                    {!available && (
                      <span
                        style={{
                          position: "absolute",
                          top: 6,
                          right: 6,
                          background: "#faad14",
                          color: "#000",
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: 4,
                          transform: "rotate(12deg)",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                          zIndex: 1,
                        }}
                      >
                        {statusInfo?.status === "full" ? "Full" : "Booked"}
                      </span>
                    )}
                    <Text
                      strong
                      style={{
                        fontSize: token.fontSizeSM,
                        color: token.colorTextHeading,
                        letterSpacing: "0.02em",
                      }}
                    >
                      {table.number}
                    </Text>
                    <TableVisual
                      capacity={table.capacity}
                      booked={!available}
                      bookedSeatIndices={statusInfo?.bookedSeatIndices ?? []}
                      availableSeatIndices={isSelected ? (statusInfo?.availableSeatIndices ?? []) : []}
                      selectedSeatIndices={isSelected ? (selectedSeatsByTable[table.id] || []) : []}
                      onSeatClick={isSelected ? (idx) => handleSeatClick(table.id, idx) : undefined}
                    />
                    <Text
                      type="secondary"
                      style={{ fontSize: token.fontSizeSM, fontWeight: 500 }}
                    >
                      {table.capacity} seats
                      {available && (statusInfo?.availableSeats ?? 0) < table.capacity && (
                        <> · {statusInfo.availableSeats} free</>
                      )}
                    </Text>
                    {available ? (
                      <Text
                        type="success"
                        style={{ fontSize: token.fontSizeSM, fontWeight: 600 }}
                      >
                        {isSelected ? "Select seats below" : "Available"}
                      </Text>
                    ) : (
                      <Text
                        type="secondary"
                        style={{ fontSize: token.fontSizeSM }}
                      >
                        Free at {availableAt}
                      </Text>
                    )}
                  </div>
                </Col>
              );
            })}
          </Row>
          <Flex
            gap={token.marginLG}
            style={{
              paddingTop: token.padding,
              borderTop: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <Flex align="center" gap={8}>
              <TableVisual capacity={2} booked={false} />
              <Text type="secondary">2-seat</Text>
            </Flex>
            <Flex align="center" gap={8}>
              <TableVisual capacity={4} booked={false} />
              <Text type="secondary">4-seat</Text>
            </Flex>
            <Flex align="center" gap={8}>
              <TableVisual capacity={6} booked={false} />
              <Text type="secondary">6-seat</Text>
            </Flex>
          </Flex>
            </>
          )}
        </>
      ) : (
        <Alert
          title={slotValidation.message || "Select date and time to see which tables are available."}
          type={slotValidation.message === "This time slot has already passed." ? "warning" : "info"}
          showIcon
        />
      )}
    </Flex>
  );
}
