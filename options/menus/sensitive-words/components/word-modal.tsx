import { Form, Input, Modal } from "antd"
import { useEffect, useState } from "react"

import type { SensitiveWord } from "~types"

interface WordModalProps {
  open: boolean
  mode: "create" | "edit"
  platformName: string
  initialWord?: SensitiveWord
  onClose: () => void
  onSubmit: (word: string) => void | Promise<void>
}

export function WordModal({
  open,
  mode,
  platformName,
  initialWord,
  onClose,
  onSubmit
}: WordModalProps) {
  const [form] = Form.useForm<{ word: string }>()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) {
      form.resetFields()
      setSubmitting(false)
      return
    }

    form.setFieldsValue({
      word: initialWord?.word || ""
    })
  }, [form, initialWord, open])

  const handleOk = async () => {
    const values = await form.validateFields()
    setSubmitting(true)

    try {
      await onSubmit(values.word)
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
      title={mode === "edit" ? `编辑敏感词 - ${platformName}` : `新增敏感词 - ${platformName}`}>
      <Form form={form} layout="vertical">
        <Form.Item
          label="敏感词"
          name="word"
          rules={[{ required: true, whitespace: true, message: "请输入敏感词" }]}>
          <Input maxLength={100} placeholder="输入敏感词" />
        </Form.Item>
      </Form>
    </Modal>
  )
}
