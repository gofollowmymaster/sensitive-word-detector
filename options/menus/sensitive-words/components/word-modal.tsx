import { Form, Input, Modal, Select } from "antd"
import { useEffect, useState } from "react"

import type { SensitiveWord, SensitiveWordSeverity } from "~types"

interface WordModalProps {
  open: boolean
  mode: "create" | "edit"
  platformName: string
  initialWord?: SensitiveWord
  onClose: () => void
  onSubmit: (values: {
    word: string
    severity: SensitiveWordSeverity
  }) => void | Promise<void>
}

export function WordModal({
  open,
  mode,
  platformName,
  initialWord,
  onClose,
  onSubmit
}: WordModalProps) {
  const [form] = Form.useForm<{
    word: string
    severity: SensitiveWordSeverity
  }>()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) {
      form.resetFields()
      setSubmitting(false)
      return
    }

    form.setFieldsValue({
      word: initialWord?.word || "",
      severity: initialWord?.severity || "normal"
    })
  }, [form, initialWord, open])

  const handleOk = async () => {
    const values = await form.validateFields()
    setSubmitting(true)

    try {
      await onSubmit(values)
      form.resetFields()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      destroyOnHidden
      okButtonProps={{ loading: submitting }}
      okText={mode === "edit" ? "保存" : "新增"}
      onCancel={onClose}
      onOk={() => void handleOk()}
      open={open}
      title={
        mode === "edit"
          ? `编辑敏感词 - ${platformName}`
          : `新增敏感词 - ${platformName}`
      }>
      <Form form={form} layout="vertical">
        <Form.Item
          label="敏感词"
          name="word"
          rules={[
            { required: true, whitespace: true, message: "请输入敏感词" }
          ]}>
          <Input maxLength={100} placeholder="输入敏感词" />
        </Form.Item>
        <Form.Item label="级别" name="severity" rules={[{ required: true }]}>
          <Select
            options={[
              { label: "高危", value: "high" },
              { label: "一般", value: "normal" }
            ]}
            placeholder="请选择级别"
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}
