import {
  DeleteOutlined,
  EyeOutlined,
  GlobalOutlined,
  ReloadOutlined
} from "@ant-design/icons"
import {
  Alert,
  Button,
  Card,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography
} from "antd"
import type { ColumnsType } from "antd/es/table"
import { useState } from "react"

import { API_CONFIG } from "~constants"
import type { Platform } from "~types"

import { AddPlatformModal } from "./add-platform-modal"
import { DomainModal } from "./domain-modal"

interface PlatformManagementTabProps {
  platforms: Platform[]
  lastSyncTime: number | null
  isSyncing: boolean
  formatSyncTime: (timestamp: number | null) => string
  onSync: () => void
  onAddPlatform: (name: string, domains: string[]) => void | Promise<void>
  onDeletePlatform: (platformId: string) => void | Promise<void>
  onAddDomains: (platformId: string, domains: string[]) => Promise<void>
  onRemoveDomain: (platformId: string, domain: string) => Promise<void>
  onViewWords: (platformId: string) => void
  onReset: () => void | Promise<void>
}

export function PlatformManagementTab({
  platforms,
  lastSyncTime,
  isSyncing,
  formatSyncTime,
  onSync,
  onAddPlatform,
  onDeletePlatform,
  onAddDomains,
  onRemoveDomain,
  onViewWords,
  onReset
}: PlatformManagementTabProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isDomainModalOpen, setIsDomainModalOpen] = useState(false)
  const [domainModalPlatform, setDomainModalPlatform] =
    useState<Platform | null>(null)
  const cloudSyncConfigured = Boolean(
    API_CONFIG.BASE_URL && API_CONFIG.AUTH_KEY
  )

  const handleAddPlatform = async (values: {
    name: string
    domains: string[]
  }) => {
    await onAddPlatform(values.name, values.domains)
    setIsAddModalOpen(false)
  }

  const columns: ColumnsType<Platform> = [
    {
      title: "平台名称",
      dataIndex: "name",
      key: "name",
      render: (_, platform) => (
        <Space>
          <span>{platform.id.startsWith("cloud-") ? "☁️" : "📁"}</span>
          <Typography.Text strong>{platform.name}</Typography.Text>
        </Space>
      )
    },
    {
      title: "类型",
      key: "type",
      width: 110,
      render: (_, platform) => (
        <Tag color={platform.id.startsWith("cloud-") ? "blue" : "default"}>
          {platform.id.startsWith("cloud-") ? "云端平台" : "本地平台"}
        </Tag>
      )
    },
    {
      title: "敏感词数量",
      key: "words",
      width: 120,
      render: (_, platform) => platform.words.length
    },
    {
      title: "域名数量",
      key: "domains",
      width: 120,
      render: (_, platform) => platform.domains?.length || 0
    },
    {
      title: "操作",
      key: "actions",
      width: 240,
      render: (_, platform) => (
        <Space size="small">
          <Button
            icon={<EyeOutlined />}
            onClick={() => onViewWords(platform.id)}
            size="small"
            type="text">
            查看
          </Button>
          <Button
            icon={<GlobalOutlined />}
            onClick={() => {
              const latest =
                platforms.find((item) => item.id === platform.id) || platform
              setDomainModalPlatform(latest)
              setIsDomainModalOpen(true)
            }}
            size="small"
            type="text">
            域名
          </Button>
          {!platform.id.startsWith("cloud-") ? (
            <Popconfirm
              title="删除平台"
              description="删除后平台下的所有敏感词也会被删除。"
              okText="删除"
              cancelText="取消"
              onConfirm={() => onDeletePlatform(platform.id)}>
              <Button danger icon={<DeleteOutlined />} size="small" type="text">
                删除
              </Button>
            </Popconfirm>
          ) : null}
        </Space>
      )
    }
  ]

  return (
    <Space direction="vertical" size={16} style={{ display: "flex" }}>
      <Card>
        {!cloudSyncConfigured ? (
          <Alert
            message="云端同步未配置"
            description="请在 .env 中配置 PLASMO_PUBLIC_API_BASE_URL 和 PLASMO_PUBLIC_API_AUTH_KEY 后再使用手动同步。"
            showIcon
            style={{ marginBottom: 16 }}
            type="warning"
          />
        ) : null}
        <div
          style={{
            alignItems: "flex-start",
            display: "flex",
            justifyContent: "space-between",
            width: "100%"
          }}>
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              云端同步
            </Typography.Title>
            <Typography.Text type="secondary">
              上次同步：{formatSyncTime(lastSyncTime)}
            </Typography.Text>
          </div>
          <Space>
            <Button
              disabled={!cloudSyncConfigured}
              icon={<ReloadOutlined />}
              loading={isSyncing}
              onClick={onSync}
              type="primary">
              {isSyncing ? "同步中..." : "手动同步云端词库"}
            </Button>
            <Popconfirm
              title="重置默认词库"
              description="所有自定义修改都会丢失，确认继续吗？"
              okText="重置"
              cancelText="取消"
              onConfirm={() => onReset()}>
              <Button danger>重置默认词库</Button>
            </Popconfirm>
          </Space>
        </div>
      </Card>

      <Card
        title="平台列表"
        extra={
          <Button type="primary" onClick={() => setIsAddModalOpen(true)}>
            新增平台
          </Button>
        }>
        <Table
          columns={columns}
          dataSource={platforms}
          pagination={false}
          rowKey="id"
        />
      </Card>

      <AddPlatformModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddPlatform}
      />

      <DomainModal
        platform={domainModalPlatform}
        platforms={platforms}
        isOpen={isDomainModalOpen}
        onClose={() => {
          setDomainModalPlatform(null)
          setIsDomainModalOpen(false)
        }}
        onAddDomains={onAddDomains}
        onRemoveDomain={onRemoveDomain}
      />
    </Space>
  )
}
