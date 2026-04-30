import { Card, Space, Switch, Typography } from "antd"

import type { DetectionSettings } from "~types"

interface SettingsTabProps {
  settings: DetectionSettings
  onToggleApiDetection: (enabled: boolean) => void | Promise<void>
  onToggleAutoSwitchByDomain: (enabled: boolean) => void | Promise<void>
  onToggleCaseSensitive: (enabled: boolean) => void | Promise<void>
}

export function SettingsTab({
  settings,
  onToggleApiDetection,
  onToggleAutoSwitchByDomain,
  onToggleCaseSensitive
}: SettingsTabProps) {
  return (
    <Space direction="vertical" size={16} style={{ display: "flex" }}>
      <Card title="检测配置">
        <Space direction="vertical" size={20} style={{ display: "flex" }}>
          <div
            style={{
              alignItems: "center",
              display: "flex",
              justifyContent: "space-between",
              gap: "16px"
            }}>
            <div>
              <Typography.Text strong>是否检测接口</Typography.Text>
              <br />
              <Typography.Text type="secondary">
                开启后仅在当前存在有效平台时注入接口拦截器
              </Typography.Text>
            </div>
            <Switch
              checked={settings.apiDetectionEnabled}
              checkedChildren="开启"
              unCheckedChildren="关闭"
              onChange={onToggleApiDetection}
            />
          </div>

          <div
            style={{
              alignItems: "center",
              display: "flex",
              justifyContent: "space-between",
              gap: "16px"
            }}>
            <div>
              <Typography.Text strong>是否自动按域名切换词库</Typography.Text>
              <br />
              <Typography.Text type="secondary">
                开启后按当前页面域名自动匹配平台；关闭后仅使用 popup
                中手动选择的平台
              </Typography.Text>
            </div>
            <Switch
              checked={settings.autoSwitchByDomain}
              checkedChildren="开启"
              unCheckedChildren="关闭"
              onChange={onToggleAutoSwitchByDomain}
            />
          </div>

          <div
            style={{
              alignItems: "center",
              display: "flex",
              justifyContent: "space-between",
              gap: "16px"
            }}>
            <div>
              <Typography.Text strong>大小写敏感</Typography.Text>
              <br />
              <Typography.Text type="secondary">
                开启后仅匹配大小写完全一致的敏感词
              </Typography.Text>
            </div>
            <Switch
              checked={settings.caseSensitive}
              checkedChildren="开启"
              unCheckedChildren="关闭"
              onChange={onToggleCaseSensitive}
            />
          </div>
        </Space>
      </Card>
    </Space>
  )
}
