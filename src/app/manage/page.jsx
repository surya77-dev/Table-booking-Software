"use client";

import { Layout, Tabs, Typography, Menu, Row, Col } from "antd";
import {
  CalendarOutlined,
  UnorderedListOutlined,
  TableOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useRouter, usePathname } from "next/navigation";
import ManageTableMap from "@/components/ManageTableMap";
import ReservationList from "@/components/ReservationList";
import ReservationDetailPanel from "@/components/ReservationDetailPanel";
import WeeklyReservationChart from "@/components/WeeklyReservationChart";
import WaitlistPanel from "@/components/WaitlistPanel";

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

const TAB_KEYS = {
  reservation_list: "reservation_list",
  reservation_detail: "reservation_detail",
  table_reservation: "table_reservation",
  waitlist: "waitlist",
};

export default function ManagePage() {
  const router = useRouter();
  const pathname = usePathname();
  const activeTab = pathname?.includes("manage") ? "table_reservation" : null;

  const tabItems = [
    { key: TAB_KEYS.reservation_list, label: "Reservation list", children: <ReservationList /> },
    {
      key: TAB_KEYS.table_reservation,
      label: "Table Reservation",
      children: <ManageTableMap />,
    },
    {
      key: TAB_KEYS.waitlist,
      label: "Waitlist",
      children: <WaitlistPanel />,
    },
  ];

  return (
    <Layout style={{ minHeight: "100vh", background: "#fff" }}>
      <Sider width={64} style={{ background: "#fafafa", borderRight: "1px solid #f0f0f0" }}>
        <div
          style={{
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderBottom: "1px solid #f0f0f0",
          }}
        >
          <span style={{ fontWeight: 700, fontSize: 18 }}>TG</span>
        </div>
        <Menu
          mode="inline"
          selectedKeys={["table"]}
          style={{ borderRight: 0, background: "transparent" }}
          items={[
            {
              key: "table",
              icon: <TableOutlined />,
              style: { margin: "8px 0", borderRadius: 8, marginLeft: 8, marginRight: 8 },
            },
          ]}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            padding: "0 24px",
            background: "#fff",
            borderBottom: "1px solid #f0f0f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <Title level={4} style={{ margin: 0 }}>
              Table Reservation
            </Title>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {new Date().toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </Typography.Text>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Typography.Link onClick={() => router.push("/booking")}>
              Guest booking
            </Typography.Link>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <UserOutlined /> Joseph S.
            </span>
          </div>
        </Header>

        <Content style={{ padding: 24, display: "flex", gap: 24 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Tabs defaultActiveKey={TAB_KEYS.table_reservation} items={tabItems} />
          </div>

          <div style={{ width: 320, flexShrink: 0 }}>
            <ReservationDetailPanel />
            <WeeklyReservationChart />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
