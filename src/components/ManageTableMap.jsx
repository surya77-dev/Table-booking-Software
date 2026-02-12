"use client";

import {
  DatePicker,
  TimePicker,
  Typography,
  Space,
  Row,
  Col,
  Flex,
  Tag,
} from "antd";
import theme from "antd/es/theme";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);
import { useDispatch, useSelector } from "react-redux";
import { useState } from "react";
import {
  TABLES,
  getTableAvailability,
  getTablesByCategory,
  getLargeGroupSuggestions,
} from "@/utils/tableData";
import { setSelectedReservation, setCategoryFilter } from "@/redux/bookingSlice";
import { validateSlot, getDefaultSlot } from "@/utils/slotValidation";
import TableVisual from "./TableVisual";
import { TABLE_CATEGORIES } from "@/constants/bookingStatus";

const { Text } = Typography;
const SLOT_INTERVAL = 30;

function disabledDate(current) {
  return current && current.isBefore(dayjs(), "day");
}

export default function ManageTableMap() {
  const { token } = theme.useToken();
  const dispatch = useDispatch();
  const bookings = useSelector((state) => state.booking.bookings);
  const categoryFilter = useSelector((state) => state.booking.categoryFilter);

  const defaultSlot = getDefaultSlot();
  const [date, setDate] = useState(defaultSlot.date);
  const [time, setTime] = useState(defaultSlot.time);
  const [groupSize, setGroupSize] = useState(8);

  const slotValid = validateSlot(date, time).valid;
  const availability = slotValid ? getTableAvailability(bookings, date, time) : {};
  const tablesToShow = getTablesByCategory(categoryFilter);
  const dateStr = date?.format?.("YYYY-MM-DD");
  const timeStr = time?.format?.("HH:mm");
  const largeGroupSuggestions =
    slotValid && dateStr && timeStr && groupSize > 6
      ? getLargeGroupSuggestions(groupSize, 120, bookings, dateStr, timeStr)
      : [];

  return (
    <Flex vertical gap={token.marginMD}>
      <Space wrap size="middle">
        <Flex vertical gap={4}>
          <Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            Date
          </Text>
          <DatePicker
            value={date || null}
            onChange={setDate}
            disabledDate={disabledDate}
            format="YYYY-MM-DD"
            style={{ minWidth: 140 }}
          />
        </Flex>
        <Flex vertical gap={4}>
          <Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            Time
          </Text>
          <TimePicker
            value={time || null}
            onChange={setTime}
            minuteStep={SLOT_INTERVAL}
            format="HH:mm"
            style={{ minWidth: 140 }}
          />
        </Flex>
      </Space>

      <Space wrap>
        {TABLE_CATEGORIES.map((cat) => (
          <Tag
            key={cat}
            color={categoryFilter === cat ? "gold" : "default"}
            style={{ cursor: "pointer" }}
            onClick={() => dispatch(setCategoryFilter(cat))}
          >
            {cat}
          </Tag>
        ))}
      </Space>

      {slotValid ? (
        <>
        <Row gutter={[12, 12]}>
          {tablesToShow.map((table) => {
            const info = availability[table.id];
            const status = info?.status ?? "available";
            const booking = info?.currentBooking ?? null;
            const overlappingBookings = info?.overlappingBookings ?? [];
            const availableSeats = info?.availableSeats ?? table.capacity;
            const isBooked = overlappingBookings.length > 0;

            const cap = table.capacity;
            const filledSeatIndices = overlappingBookings.flatMap((b) => {
              const indices = b.seatIndices ?? Array.from({ length: Math.min(b.guests ?? 0, cap) }, (_, i) => i);
              const n = b.occupiedSeats ?? b.guests ?? 0;
              return indices.slice(0, n);
            });

            const wrapperStyle = {
              cursor: "pointer",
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
              ...(status === "full" || overlappingBookings.length > 0 ? { opacity: 0.9 } : {}),
            };

            return (
              <Col xs={12} sm={8} md={6} key={table.id}>
                <div
                  style={wrapperStyle}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "scale(1.03)";
                    e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,0,0,0.12)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "none";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                  onClick={() =>
                    dispatch(
                      setSelectedReservation(booking ?? { tableId: table.id, table, date, time })
                    )
                  }
                >
                  {(isBooked || status === "full") && (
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
                      {status === "full" ? "Full" : status === "occupied" ? "Occupied" : status === "vacated_early" ? "Vacated" : "Booked"}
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
                    booked={isBooked || status === "full"}
                    bookedSeatIndices={info?.bookedSeatIndices ?? []}
                    filledSeatIndices={filledSeatIndices}
                  />
                  <Text
                    type="secondary"
                    style={{ fontSize: token.fontSizeSM, fontWeight: 500 }}
                  >
                    {table.capacity} seats
                    {availableSeats < table.capacity && (
                      <> · {availableSeats} free</>
                    )}
                  </Text>
                </div>
              </Col>
            );
          })}
        </Row>
        {largeGroupSuggestions.length > 0 && (
          <Flex vertical style={{ marginTop: token.marginLG }}>
            <Text strong style={{ fontSize: token.fontSizeSM }}>
              Large group suggestions
            </Text>
            <Flex align="center" gap={8} style={{ marginBottom: token.marginXS }}>
              <Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                Group size
              </Text>
              <input
                type="number"
                min={7}
                max={20}
                value={groupSize}
                onChange={(e) => setGroupSize(Number(e.target.value) || 7)}
                style={{
                  width: 80,
                  padding: 4,
                  borderRadius: 4,
                  border: `1px solid ${token.colorBorder}`,
                  fontSize: token.fontSizeSM,
                }}
              />
            </Flex>
            <Space wrap size="small">
              {largeGroupSuggestions.map((s) => (
                <Tag key={s.label} color="blue">
                  {s.label} · {s.totalSeats} seats
                </Tag>
              ))}
            </Space>
          </Flex>
        )}
        </>
      ) : (
        <Text type="secondary">Select date and time.</Text>
      )}
    </Flex>
  );
}
