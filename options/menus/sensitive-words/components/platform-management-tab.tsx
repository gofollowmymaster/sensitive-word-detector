import { DeleteOutlined, GlobalOutlined, ReloadOutlined } from "@ant-design/icons"
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  Popconfirm,
  Space,
  Statistic,
  Table,
  Tag,
  Typography
} from "antd"
import type { ColumnsType } from "antd/es/table"
import { useState } from "react"

import type { Platform } from "~types"

interface PlatformManagementTabProps {
  platforms: Platform[]
  cloudStats: Map<string, number>
  lastSyncTime: number | null
  isSyncing: boolean
  syncStatus: string
  formatSyncTime: (timestamp: number | null) => string
  onSync: () => void
  onAddPlatform: (name: string) => void | Promise<void>
  onDeletePlatform: (platformId: string) => void | Promise<void>
  onManageDomains: (platform: Platform) => void
  onReset: () => void | Promise<void>
}

export function PlatformManagementTab({
  platforms,
  cloudStats,
  lastSyncTime,
  isSyncing,
  syncStatus,
  formatSyncTime,
  onSync,
  onAddPlatform,
  onDeletePlatform,
  onManageDomains,
  onReset
}: PlatformManagementTabProps) {
  const [form] = Form.useForm<{ name: string }>()
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async ({ name }: { name: string }) => {
    setSubmitting(true)
    try {
      await onAddPlatform(name)
      form.resetFields()
    } finally {
      setSubmitting(false)
    }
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
      width: 180,
      render: (_, platform) => (
        <Space size="small">
          <Button
            icon={<GlobalOutlined />}
            onClick={() => onManageDomains(platform)}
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
              <Button
                danger
                icon={<DeleteOutlined />}
                size="small"
                type="text">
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
        <Space
          align="start"
          direction="vertical"
          size={16}
          style={{ display: "flex" }}>
          <Space
            align="start"
            style={{ justifyContent: "space-between", width: "100%" }}>
            <div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                云端同步
              </Typography.Title>
              <Typography.Text type="secondary">
                上次同步：{formatSyncTime(lastSyncTime)}
              </Typography.Text>
            </div>
            <Popconfirm
              title="重置默认词库"
              description="所有自定义修改都会丢失，确认继续吗？"
              okText="重置"
              cancelText="取消"
              onConfirm={() => onReset()}>
              <Button danger>重置默认词库</Button>
            </Popconfirm>
          </Space>

          <Space size={12} wrap>
            {cloudStats.size === 0 ? (
              <Typography.Text type="secondary">暂无云端数据</Typography.Text>
            ) : (
              Array.from(cloudStats.entries()).map(([supplier, count]) => (
                <Card key={supplier} size="small">
                  <Statistic title={supplier.toUpperCase()} value={count} suffix="个词" />
                </Card>
              ))
            )}
          </Space>

          <Space direction="vertical" size={12} style={{ display: "flex" }}>
            <Button
              icon={<ReloadOutlined />}
              loading={isSyncing}
              onClick={onSync}
              type="primary">
              {isSyncing ? "同步中..." : "手动同步云端词库"}
            </Button>
            {syncStatus ? (
              <Alert
                message={syncStatus}
                type={
                  syncStatus.includes("失败") || syncStatus.includes("出错")
                    ? "error"
                    : "success"
                }
                showIcon
              />
            ) : null}
          </Space>
        </Space>
      </Card>

      <Card
        title="新增平台"
        extra={<Typography.Text type="secondary">仅本地平台可新增</Typography.Text>}>
        <Form form={form} layout="inline" onFinish={handleSubmit}>
          <Form.Item
            name="name"
            rules={[{ required: true, whitespace: true, message: "请输入平台名称" }]}>
            <Input placeholder="输入平台名称" style={{ width: 280 }} />
          </Form.Item>
          <Form.Item>
            <Button htmlType="submit" loading={submitting} type="primary">
              添加平台
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card title="平台列表">
        <Table
          columns={columns}
          dataSource={platforms}
          pagination={false}
          rowKey="id"
        />
      </Card>
    </Space>
  )
}
