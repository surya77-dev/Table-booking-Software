"use client";

import { Tooltip } from "antd";

const LABELS = {
  2: "2-person table",
  4: "4-person table",
  6: "6-person table",
};

/** Seat (chair) shape - rounded rectangle, no border */
const seatBase = {
  borderRadius: 6,
  position: "absolute",
};

/** Green for booked seat(s); default for available seats on same table */
const BOOKED_SEAT_GREEN = "#22c55e";
const DEFAULT_SEAT = "rgba(51, 65, 85, 0.35)";
const FILLED_SEAT = "#334155";
const SELECTED_SEAT = "#3b82f6";

/**
 * Actual table structure: tabletop + seats around it. No card borders.
 * bookedSeatIndices: array of seat indices that are reserved (green); or use bookedSeats count (first N).
 * occupiedSeats: (staff) number actually filled (dark).
 * When selectable: availableSeatIndices, selectedSeatIndices, onSeatClick.
 */
export default function TableVisual({
  capacity,
  booked,
  occupiedSeats,
  bookedSeats,
  bookedSeatIndices,
  filledSeatIndices,
  availableSeatIndices,
  selectedSeatIndices,
  onSeatClick,
}) {
  const cap = capacity === 2 || capacity === 4 || capacity === 6 ? capacity : 4;
  const filledIndicesSet = Array.isArray(filledSeatIndices)
    ? new Set(filledSeatIndices)
    : null;
  const filledCount = Math.min(occupiedSeats ?? 0, cap);
  const bookedIndices = Array.isArray(bookedSeatIndices)
    ? bookedSeatIndices
    : booked && bookedSeats != null
      ? Array.from({ length: Math.min(bookedSeats, cap) }, (_, i) => i)
      : [];
  const availableSet = new Set(Array.isArray(availableSeatIndices) ? availableSeatIndices : []);
  const selectedSet = new Set(Array.isArray(selectedSeatIndices) ? selectedSeatIndices : []);
  const isSelectable = availableSet.size > 0 && typeof onSeatClick === "function";

  const tableTopStyle = {
    position: "absolute",
    background: booked || bookedIndices.length > 0
      ? "linear-gradient(160deg, #4a5568 0%, #3d4756 100%)"
      : "linear-gradient(160deg, #5a6578 0%, #475569 100%)",
    borderRadius: 10,
    boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
    opacity: booked || bookedIndices.length > 0 ? 0.82 : 1,
  };

  const getSeatAppearance = (index) => {
    const isFilled = filledIndicesSet ? filledIndicesSet.has(index) : index < filledCount;
    if (isFilled) return { bg: FILLED_SEAT, shadow: "0 2px 6px rgba(0,0,0,0.2)" };
    if (selectedSet.has(index)) return { bg: SELECTED_SEAT, shadow: "0 2px 6px rgba(59,130,246,0.4)" };
    if (bookedIndices.includes(index)) return { bg: BOOKED_SEAT_GREEN, shadow: "0 2px 6px rgba(0,0,0,0.15)" };
    return { bg: DEFAULT_SEAT, shadow: "none" };
  };

  const seatStyle = (index) => {
    const { bg, shadow } = getSeatAppearance(index);
    const clickable = isSelectable && availableSet.has(index);
    return {
      ...seatBase,
      background: bg,
      boxShadow: shadow,
      cursor: clickable ? "pointer" : "default",
      userSelect: "none",
    };
  };

  const handleSeatClick = (e, index) => {
    e?.stopPropagation?.();
    if (isSelectable && availableSet.has(index)) onSeatClick(index);
  };

  const w = cap === 2 ? 52 : cap === 4 ? 72 : 80;
  const h = cap === 2 ? 44 : cap === 4 ? 72 : 76;
  const tableW = cap === 2 ? 28 : cap === 4 ? 40 : 44;
  const tableH = cap === 2 ? 20 : cap === 4 ? 40 : 36;
  const seatW = cap === 2 ? 8 : 14;
  const seatH = cap === 2 ? 14 : 10;

  return (
    <Tooltip title={LABELS[cap]}>
      <div
        aria-label={LABELS[cap]}
        style={{
          position: "relative",
          width: w,
          height: h,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Table top - light rounded square */}
        <div
          style={{
            ...tableTopStyle,
            width: tableW,
            height: tableH,
            top: "50%",
            left: "50%",
            marginTop: -tableH / 2,
            marginLeft: -tableW / 2,
          }}
        />
        {/* Seats - clickable when selectable, otherwise static */}
        {cap === 2 && (
          <>
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 0)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 0)} style={{ ...seatStyle(0), left: 2, top: "50%", marginTop: -seatH / 2, width: seatW, height: seatH }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 1)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 1)} style={{ ...seatStyle(1), right: 2, top: "50%", marginTop: -seatH / 2, width: seatW, height: seatH }} />
          </>
        )}
        {cap === 4 && (
          <>
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 0)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 0)} style={{ ...seatStyle(0), left: "50%", top: 2, marginLeft: -seatW / 2, width: seatW, height: seatH }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 1)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 1)} style={{ ...seatStyle(1), right: 2, top: "50%", marginTop: -seatH / 2, width: seatH, height: seatW }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 2)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 2)} style={{ ...seatStyle(2), left: "50%", bottom: 2, marginLeft: -seatW / 2, width: seatW, height: seatH }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 3)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 3)} style={{ ...seatStyle(3), left: 2, top: "50%", marginTop: -seatH / 2, width: seatH, height: seatW }} />
          </>
        )}
        {cap === 6 && (
          <>
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 0)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 0)} style={{ ...seatStyle(0), left: 12, top: 2, width: seatW, height: seatH }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 1)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 1)} style={{ ...seatStyle(1), right: 12, top: 2, width: seatW, height: seatH }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 2)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 2)} style={{ ...seatStyle(2), right: 2, top: "50%", marginTop: -seatH / 2, width: seatH, height: seatW }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 3)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 3)} style={{ ...seatStyle(3), left: 12, bottom: 2, width: seatW, height: seatH }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 4)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 4)} style={{ ...seatStyle(4), right: 12, bottom: 2, width: seatW, height: seatH }} />
            <div role="button" tabIndex={0} onClick={(e) => handleSeatClick(e, 5)} onKeyDown={(e) => e.key === "Enter" && handleSeatClick(e, 5)} style={{ ...seatStyle(5), left: 2, top: "50%", marginTop: -seatH / 2, width: seatH, height: seatW }} />
          </>
        )}
      </div>
    </Tooltip>
  );
}
