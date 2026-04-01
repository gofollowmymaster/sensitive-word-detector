import {
  AppstoreOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined
} from "@ant-design/icons"
import { Button, Layout, Menu, Typography } from "antd"
import type React from "react"
import { useMemo, useState } from "react"

import type { MenuNavItem } from "./menu-nav.types"
import styles from "./options-shell.module.css"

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
    <div className={styles.shell}>
      <Layout className={styles.frame}>
        <Layout.Sider
          breakpoint="lg"
          collapsed={collapsed}
          collapsedWidth={68}
          className={`${styles.sidebar} ${
            collapsed ? styles.sidebarCollapsed : ""
          }`}
          trigger={null}
          width={228}>
          <div className={styles.sidebarInner}>
            <div className={styles.brandRow}>
              {!collapsed ? (
                <div className={styles.brand}>
                  <Typography.Title className={styles.title} level={5}>
                    {title}
                  </Typography.Title>
                  {subtitle ? (
                    <Typography.Text className={styles.subtitle} type="secondary">
                      {subtitle}
                    </Typography.Text>
                  ) : null}
                </div>
              ) : (
                <div className={styles.brandMark}>{title.slice(0, 1)}</div>
              )}
              <Button
                aria-label={collapsed ? "展开菜单" : "折叠菜单"}
                className={styles.collapseButton}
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
        <Layout.Content className={styles.content}>
          <div className={styles.contentInner}>{children}</div>
        </Layout.Content>
      </Layout>
    </div>
  )
}
