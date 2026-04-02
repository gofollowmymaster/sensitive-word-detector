import {
  AppstoreOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined
} from "@ant-design/icons"
import { Button, Layout, Menu, Typography } from "antd"
import type React from "react"
import { useMemo, useState } from "react"

import type { MenuNavItem } from "./menu-nav.types"

interface OptionsShellProps {
  title: string
  subtitle: string
  items: MenuNavItem[]
  activeKey: string
  onSelect: (item: MenuNavItem) => void
  children: React.ReactNode
}

export const OptionsShell: React.FC<OptionsShellProps> = ({
  title,
  subtitle,
  items,
  activeKey,
  onSelect,
  children
}) => {
  const [collapsed, setCollapsed] = useState(false)

  const menuItems = useMemo(
    () =>
      items.map((item) => ({
        key: item.key,
        icon: item.icon ? <span>{item.icon}</span> : <AppstoreOutlined />,
        label: item.label,
        title: item.description || item.label
      })),
    [items]
  )

  return (
    <div className='h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_#dbeafe_0,_transparent_28%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)] p-3 [font-family:"SF_Pro_Text","PingFang_SC","Helvetica_Neue",sans-serif] max-[980px]:p-2'>
      <Layout className="mx-auto h-[calc(100vh-24px)] max-w-[1320px] gap-3 overflow-hidden !bg-transparent max-[980px]:h-[calc(100vh-16px)] max-[980px]:gap-2">
        <Layout.Sider
          breakpoint="lg"
          collapsed={collapsed}
          collapsedWidth={68}
          className={`options-sidebar sticky top-3 h-[calc(100vh-24px)] self-start overflow-hidden !bg-transparent !max-w-[228px] !min-w-[228px] !w-[228px] flex-[0_0_auto] max-[980px]:top-2 max-[980px]:h-[calc(100vh-16px)] ${
            collapsed ? "!max-w-[68px] !min-w-[68px] !w-[68px]" : ""
          }`}
          trigger={null}
          width={228}>
          <div className="flex h-full flex-col gap-3 rounded-[20px] border border-[rgba(148,163,184,0.18)] bg-[rgba(255,255,255,0.92)] px-[10px] py-3 shadow-[0_18px_48px_rgba(15,23,42,0.08)] [backdrop-filter:blur(18px)]">
            <div className="flex min-h-[32px] items-center justify-between gap-2">
              {!collapsed ? (
                <div className="flex min-w-0 flex-col gap-[2px]">
                  <Typography.Title
                    className="m-0! text-[#0f172a]! leading-[1.2]!"
                    level={5}>
                    {title}
                  </Typography.Title>
                  {subtitle ? (
                    <Typography.Text
                      className="m-0! overflow-hidden text-ellipsis whitespace-nowrap text-[12px] leading-[1.3] text-[#667085]!"
                      type="secondary">
                      {subtitle}
                    </Typography.Text>
                  ) : null}
                </div>
              ) : (
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[linear-gradient(135deg,#dbeafe_0%,#c7d2fe_100%)] font-700 text-[#1e293b]">
                  {title.slice(0, 1)}
                </div>
              )}
              <Button
                aria-label={collapsed ? "展开菜单" : "折叠菜单"}
                className="shrink-0"
                icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                onClick={() => setCollapsed((current) => !current)}
                type="text"
              />
            </div>
            <Menu
              inlineCollapsed={collapsed}
              items={menuItems}
              selectedKeys={[activeKey]}
              onClick={({ key }) => {
                const item = items.find((currentItem) => currentItem.key === key)
                if (item) {
                  onSelect(item)
                }
              }}
            />
          </div>
        </Layout.Sider>
        <Layout.Content className="min-w-0 flex-[1_1_auto] overflow-hidden max-[980px]:min-w-full">
          <div className="h-full overflow-y-auto overflow-x-hidden pr-1">
            {children}
          </div>
        </Layout.Content>
      </Layout>
    </div>
  )
}
