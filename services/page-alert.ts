import { API_CONFIG } from "~constants"

import { httpClient } from "./http-client"

const ALERT_CHAT_ID_BY_SUBAPP_PREFIX: Record<string, string> = {
  "subapp-admin-wms": "oc_53c55ecd6de116ea61744402958abce8",
  "subapp-admin-mos": "oc_53c55ecd6de116ea61744402958abce1",
  "subapp-admin-bms": "oc_53c55ecd6de116ea61744402958abce2"
}

interface PageAlertPayload {
  platformName: string
  pageUrl: string
  sensitiveWords: string[]
}

function resolveReceiveId(pageUrl: string): string | null {
  const matchedEntry = Object.entries(ALERT_CHAT_ID_BY_SUBAPP_PREFIX).find(
    ([prefix]) => pageUrl.includes(prefix)
  )

  return matchedEntry?.[1] || null
}

export async function sendPageSensitiveAlert(payload: PageAlertPayload) {
  if (!API_CONFIG.BASE_URL || !API_CONFIG.AUTH_KEY) {
    return { success: false, reason: "missing-config" as const }
  }

  const receiveId = resolveReceiveId(payload.pageUrl)
  if (!receiveId) {
    return { success: false, reason: "missing-route" as const }
  }

  const sensitiveWordsText = payload.sensitiveWords.join("、")

  await httpClient.post(API_CONFIG.ENDPOINTS.ROBOT_SEND_FEISHU_CARD_MESSAGE, {
    content:
      `服务商:<text_tag color='blue'>${payload.platformName}</text_tag>\n` +
      `页面地址：[点击查看页面](${payload.pageUrl})\n` +
      `命中高危关键词：${sensitiveWordsText}\n` +
      `请及时处理！\n` +
      `<at id="all"></at>`,
    title: "页面敏感词告警",
    bgColor: "red",
    receive_id_type: "chat_id",
    receive_id: receiveId
  })

  return { success: true as const }
}
