"use client";

import { ConfigProvider } from "antd";
import ReduxProvider from "@/redux/ReduxProvider";

/** Ant Design theme tokens - modern SaaS feel */
const theme = {
  token: {
    borderRadius: 8,
    colorPrimary: "#1677ff",
  },
};

export default function Providers({ children }) {
  return (
    <ReduxProvider>
      <ConfigProvider theme={theme}>{children}</ConfigProvider>
    </ReduxProvider>
  );
}
