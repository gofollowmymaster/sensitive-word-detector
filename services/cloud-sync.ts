import type { CloudWord, SyncResult, AplusResponseWikiBlackListList } from '~types';
import { httpClient } from './http-client';

// 预设平台列表（key 用于 API 请求，name 用于展示）
const PRESET_PLATFORMS = ['aplus', 'boat', 'yurex', '袋鼠云'];

/**
 * 从云端获取指定平台的敏感词列表
 * @param supplierCode 服务商编码（平台key）
 */
async function fetchCloudWordsByPlatform(supplierCode: string): Promise<CloudWord[]> {
  const data = await httpClient.post<AplusResponseWikiBlackListList>('/wiki/blacklist', {
    type: ['文本', '链接'],
    supplierCode: supplierCode
  });

  if (data.code !== 0 && data.code !== 200) {
    throw new Error(`API 返回错误: ${data.message}`);
  }

  // 转换云端数据格式
  return data.body.list.map(item => ({
    id: item.id,
    keyword: item['关键字'],
    supplierCode: item['平台'],
    type: item['类型']
  }));
}

/**
 * 同步所有预设平台的敏感词
 * 依次请求每个平台的敏感词并合并结果
 */
async function syncAllPlatforms(): Promise<{
  success: boolean;
  totalAdded: number;
  platformResults: Array<{
    platform: string;
    words: CloudWord[];
    success: boolean;
    error?: string;
  }>;
  message: string;
}> {
  const platformResults: Array<{
    platform: string;
    words: CloudWord[];
    success: boolean;
    error?: string;
  }> = [];

  let totalAdded = 0;
  let hasError = false;

  // 依次请求每个平台的敏感词
  for (const platform of PRESET_PLATFORMS) {
    try {
      const words = await fetchCloudWordsByPlatform(platform);
      platformResults.push({
        platform,
        words,
        success: true
      });
      totalAdded += words.length;
    } catch (error) {
      hasError = true;
      platformResults.push({
        platform,
        words: [],
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      });
    }
  }

  return {
    success: !hasError,
    totalAdded,
    platformResults,
    message: hasError
      ? `部分平台同步失败，共成功 ${totalAdded} 个词`
      : `成功同步 ${totalAdded} 个敏感词`
  };
}

/**
 * 从云端获取敏感词列表（兼容旧方法，获取所有平台）
 * @deprecated 请使用 syncAllPlatforms 方法
 */
async function fetchCloudWords(): Promise<CloudWord[]> {
  const result = await syncAllPlatforms();
  return result.platformResults.flatMap(p => p.words);
}

/**
 * 执行同步操作（兼容旧方法）
 * @deprecated 请使用 syncAllPlatforms 方法
 * @returns 同步结果
 */
async function syncWords(): Promise<SyncResult> {
  try {
    const result = await syncAllPlatforms();

    return {
      success: result.success,
      added: result.totalAdded,
      deleted: 0,
      message: result.message
    };
  } catch (error) {
    return {
      success: false,
      added: 0,
      deleted: 0,
      message: error instanceof Error ? error.message : '同步失败'
    };
  }
}

export const cloudSyncService = {
  syncAllPlatforms,
  fetchCloudWords,
  syncWords
};
