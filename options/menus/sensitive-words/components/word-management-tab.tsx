import {
  Button,
  Card,
  Empty,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography
} from "antd"
import type { ColumnsType } from "antd/es/table"
import { useMemo } from "react"

import type { Platform, SensitiveWord, SensitiveWordSeverity } from "~types"

import { WordModal } from "./word-modal"

interface WordManagementTabProps {
  platforms: Platform[]
  selectedPlatform: string
  currentPlatform?: Platform
  wordModalState: {
    mode: "create" | "edit"
    platformId: string
    word?: SensitiveWord
  } | null
  getPlatformTypeText: (platform: Platform) => string
  getWordSourceText: (word: SensitiveWord) => string
  onSelectPlatform: (platformId: string) => void
  onAddWord: (
    platformId: string,
    payload: { word: string; severity: SensitiveWordSeverity }
  ) => void | Promise<void>
  onUpdateWord: (
    platformId: string,
    wordId: string,
    payload: { word: string; severity: SensitiveWordSeverity }
  ) => void | Promise<void>
  onToggleWordEnabled: (
    platformId: string,
    wordId: string,
    enabled: boolean
  ) => void | Promise<void>
  onDeleteWord: (platformId: string, wordId: string) => void | Promise<void>
  onOpenCreate: () => void
  onOpenEdit: (word: SensitiveWord) => void
  onCloseWordModal: () => void
}

export function WordManagementTab({
  platforms,
  selectedPlatform,
  currentPlatform,
  wordModalState,
  getPlatformTypeText,
  getWordSourceText,
  onSelectPlatform,
  onAddWord,
  onUpdateWord,
  onToggleWordEnabled,
  onDeleteWord,
  onOpenCreate,
  onOpenEdit,
  onCloseWordModal
}: WordManagementTabProps) {
  const columns: ColumnsType<SensitiveWord> = useMemo(
    () => [
      {
        title: "敏感词",
        dataIndex: "word",
        key: "word",
        render: (_, word) => (
          <Typography.Text strong>
            {word.word ||
              (word as SensitiveWord & { keyword?: string }).keyword ||
              "-"}
          </Typography.Text>
        )
      },
      {
        title: "来源",
        key: "source",
        width: 180,
        render: (_, word) => (
          <Tag color={word.source === "cloud" ? "blue" : "default"}>
            {getWordSourceText(word)}
          </Tag>
        )
      },
      {
        title: "级别",
        key: "severity",
        width: 130,
        render: (_, word) => (
          <Tag color={word.severity === "high" ? "red" : "default"}>
            {word.severity === "high"
              ? word.source === "cloud"
                ? "高危（云端）"
                : "高危"
              : "一般"}
          </Tag>
        )
      },
      {
        title: "状态",
        key: "enabled",
        width: 120,
        render: (_, word) => (
          <Switch
            checked={word.enabled !== false}
            checkedChildren="启用"
            unCheckedChildren="禁用"
            onChange={(checked) =>
              currentPlatform &&
              onToggleWordEnabled(currentPlatform.id, word.id, checked)
            }
          />
        )
      },
      {
        title: "操作",
        key: "actions",
        width: 160,
        render: (_, word) =>
          word.source === "cloud" ? (
            <Typography.Text type="secondary">仅本地词可操作</Typography.Text>
          ) : (
            <Space size="small">
              <Button onClick={() => onOpenEdit(word)} size="small" type="text">
                编辑
              </Button>
              <Popconfirm
                title="删除敏感词"
                description="确认删除这个敏感词吗？"
                okText="删除"
                cancelText="取消"
                onConfirm={() =>
                  currentPlatform && onDeleteWord(currentPlatform.id, word.id)
                }>
                <Button danger size="small" type="text">
                  删除
                </Button>
              </Popconfirm>
            </Space>
          )
      }
    ],
    [
      getWordSourceText,
      onDeleteWord,
      onToggleWordEnabled,
      currentPlatform,
      onOpenEdit
    ]
  )

  return (
    <Space direction="vertical" size={16} style={{ display: "flex" }}>
      <Card>
        <Space direction="vertical" size={16} style={{ display: "flex" }}>
          <Space
            align="center"
            style={{ justifyContent: "space-between", width: "100%" }}
            wrap>
            <Select
              options={platforms.map((platform) => ({
                label: `${platform.name} (${getPlatformTypeText(platform)})`,
                value: platform.id
              }))}
              placeholder="请选择平台"
              style={{ minWidth: 280 }}
              value={selectedPlatform || undefined}
              onChange={onSelectPlatform}
            />
            {currentPlatform ? (
              <Button type="primary" onClick={onOpenCreate}>
                新增敏感词
              </Button>
            ) : null}
          </Space>

          {!currentPlatform ? (
            <Empty description="暂无可管理的平台，请先前往平台管理创建平台" />
          ) : (
            <>
              <Table
                columns={columns}
                dataSource={currentPlatform.words}
                locale={{ emptyText: "暂无敏感词" }}
                pagination={false}
                rowKey="id"
              />

              <WordModal
                mode={wordModalState?.mode || "create"}
                open={
                  !!wordModalState &&
                  wordModalState.platformId === currentPlatform.id
                }
                initialWord={wordModalState?.word}
                platformName={currentPlatform.name}
                onClose={onCloseWordModal}
                onSubmit={async (value) => {
                  if (!currentPlatform) return

                  if (wordModalState?.mode === "edit" && wordModalState.word) {
                    await onUpdateWord(
                      currentPlatform.id,
                      wordModalState.word.id,
                      value
                    )
                    return
                  }

                  await onAddWord(currentPlatform.id, value)
                }}
              />
            </>
          )}
        </Space>
      </Card>
    </Space>
  )
}
