"use client";

import { Tooltip, Typography } from "antd";
import theme from "antd/es/theme";

/** Symbols for table types: 2-seat (cozy), 4-seat (standard), 6-seat (large) */
const SYMBOLS = {
  2: { char: "○", label: "2-person table" },
  4: { char: "□", label: "4-person table" },
  6: { char: "⬡", label: "6-person table" },
};

const SYMBOL_COLORS = {
  2: "colorSuccess",
  4: "colorPrimary",
  6: "colorLink",
};

export default function TableSymbol({ capacity, booked }) {
  const { token } = theme.useToken();
  const config = SYMBOLS[capacity] || SYMBOLS[2];
  const colorKey = SYMBOL_COLORS[capacity] || SYMBOL_COLORS[2];
  const color = token[colorKey] ?? token.colorTextSecondary;
  return (
    <Tooltip title={config.label}>
      <Typography.Text
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: token.fontSizeHeading3,
          lineHeight: 1,
          color: booked ? token.colorTextDisabled : color,
          opacity: booked ? 0.6 : 1,
        }}
        aria-label={config.label}
      >
        {config.char}
      </Typography.Text>
    </Tooltip>
  );
}
