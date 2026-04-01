import { Alert, Button, Input, List, Modal, Space, Typography } from "antd"
import { useCallback, useMemo, useState } from "react"

import type { Platform } from "~types"
import { DomainMatcher } from "~utils/domain-matcher"

interface DomainModalProps {
  platform: Platform | null
  platforms: Platform[]
  isOpen: boolean
  onClose: () => void
  onAddDomains: (platformId: string, domains: string[]) => Promise<void>
  onRemoveDomain: (platformId: string, domain: string) => Promise<void> | void
}

export const DomainModal: React.FC<DomainModalProps> = ({
  platform,
  platforms,
  isOpen,
  onClose,
  onAddDomains,
  onRemoveDomain
}) => {
  const [domainInput, setDomainInput] = useState("")
  const [error, setError] = useState("")
  const [successCount, setSuccessCount] = useState(0)

  const handleClose = useCallback(() => {
    setDomainInput("")
    setError("")
    setSuccessCount(0)
    onClose()
  }, [onClose])

  const handleAdd = async () => {
    if (!platform || !domainInput.trim()) return

    const domains = domainInput
      .split(/[\n,，\s]+/)
      .map((domain) => domain.trim())
      .filter(Boolean)

    if (!domains.length) {
      setError("请输入至少一个域名")
      return
    }

    const invalidDomains: string[] = []
    const validDomains: string[] = []

    for (const domain of domains) {
      if (DomainMatcher.isValidDomain(domain)) {
        validDomains.push(DomainMatcher.formatDomain(domain))
      } else {
        invalidDomains.push(domain)
      }
    }

    if (invalidDomains.length) {
      setError(`以下域名格式无效: ${invalidDomains.join(", ")}`)
      return
    }

    const currentDomains = platform.domains || []
    const newDomains = validDomains.filter(
      (domain) => !currentDomains.includes(domain)
    )

    if (!newDomains.length) {
      setError("所有域名都已存在")
      return
    }

    await onAddDomains(platform.id, newDomains)
    setSuccessCount(newDomains.length)
    setDomainInput("")
    setError("")
    window.setTimeout(() => setSuccessCount(0), 3000)
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" && event.metaKey) {
      void handleAdd()
    }
  }

  const currentPlatform = useMemo(() => {
    return platforms.find((item) => item.id === platform?.id) || platform
  }, [platform, platforms])

  const domains = currentPlatform?.domains || []

  return (
    <Modal
      destroyOnHidden
      footer={null}
      onCancel={handleClose}
      open={isOpen && !!platform}
      title={platform ? `绑定域名 - ${platform.name}` : "绑定域名"}>
      <Space direction="vertical" size={16} style={{ display: "flex" }}>
        <div>
          <Typography.Text strong>
            批量添加域名（支持换行、逗号或空格分隔）
          </Typography.Text>
          <Input.TextArea
            value={domainInput}
            rows={4}
            onChange={(event) => {
              setDomainInput(event.target.value)
              setError("")
            }}
            onKeyDown={handleKeyDown}
            placeholder={`例如：\nexample.com\n*.example.com\nsub.example.com`}
            style={{ marginTop: 8 }}
          />
        </div>

        {error ? <Alert message={error} showIcon type="error" /> : null}
        {successCount > 0 ? (
          <Alert message={`成功添加 ${successCount} 个域名`} showIcon type="success" />
        ) : null}

        <Button
          disabled={!domainInput.trim()}
          onClick={() => void handleAdd()}
          type="primary">
          添加域名
        </Button>

        <div>
          <Typography.Text strong>已绑定域名（{domains.length} 个）</Typography.Text>
          <List
            bordered
            dataSource={domains}
            locale={{ emptyText: "暂无绑定域名，该平台将在所有网站生效。" }}
            renderItem={(domain) => (
              <List.Item
                actions={[
                  <Button
                    danger
                    key="delete"
                    onClick={() => platform && onRemoveDomain(platform.id, domain)}
                    type="link">
                    删除
                  </Button>
                ]}>
                {domain}
              </List.Item>
            )}
            style={{ marginTop: 8 }}
          />
        </div>

        <Alert
          description={
            <ul style={{ margin: 0, paddingInlineStart: 18 }}>
              <li>使用 `*` 作为通配符，如 `*.example.com` 可匹配所有子域名。</li>
              <li>绑定域名后，该平台仅在匹配域名下生效。</li>
              <li>未绑定域名的平台将在所有网站生效。</li>
            </ul>
          }
          message="提示"
          showIcon
          type="info"
        />
      </Space>
    </Modal>
  )
}
