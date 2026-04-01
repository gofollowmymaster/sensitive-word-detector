import { Form, Input, Modal, Typography } from "antd"
import { useEffect, useState } from "react"

interface AddPlatformModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: { name: string; domains: string[] }) => Promise<void> | void
}

export function AddPlatformModal({
  open,
  onClose,
  onSubmit
}: AddPlatformModalProps) {
  const [form] = Form.useForm<{ name: string; domainsText: string }>()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) {
      form.resetFields()
      setSubmitting(false)
    }
  }, [form, open])

  const handleOk = async () => {
    const values = await form.validateFields()
    const domains = values.domainsText
      ? values.domainsText
          .split(/[\n,，\s]+/)
          .map((domain) => domain.trim())
          .filter(Boolean)
      : []

    setSubmitting(true)

    try {
      await onSubmit({
        name: values.name,
        domains
      })
      form.resetFields()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      destroyOnHidden
      okButtonProps={{ loading: submitting }}
      okText="新增"
      onCancel={onClose}
      onOk={() => void handleOk()}
      open={open}
      title="新增本地平台">
      <Form form={form} layout="vertical">
        <Form.Item
          label="平台名称"
          name="name"
          rules={[{ required: true, whitespace: true, message: "请输入平台名称" }]}>
          <Input maxLength={50} placeholder="输入平台名称" />
        </Form.Item>
        <Form.Item label="绑定域名" name="domainsText">
          <Input.TextArea
            placeholder={"支持换行、逗号或空格分隔，例如：\nexample.com\n*.example.com"}
            rows={4}
          />
        </Form.Item>
      </Form>
      <Typography.Text type="secondary">
        不填写域名时，该平台将在所有网站生效。
      </Typography.Text>
    </Modal>
  )
}
