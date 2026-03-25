import type { CloudWord, SyncResult, AplusResponseWikiBlackListList } from '~types';
import { API_CONFIG, SYNC_TIMEOUT } from '~constants';

// 预设平台列表（key 用于 API 请求，name 用于展示）
const PRESET_PLATFORMS = ['aplus', 'boat', 'yurex', '袋鼠云'];

class CloudSyncService {
  private apiBaseUrl: string;
  private authKey: string;

  constructor() {
    this.apiBaseUrl = API_CONFIG.BASE_URL;
    this.authKey = API_CONFIG.AUTH_KEY;
  }

  /**
   * 从云端获取指定平台的敏感词列表
   * @param supplierCode 服务商编码（平台key）
   */
  async fetchCloudWordsByPlatform(supplierCode: string): Promise<CloudWord[]> {
    if (!this.apiBaseUrl) {
      throw new Error('API 基础 URL 未配置，请在 .env 文件中设置 PLASMO_PUBLIC_API_BASE_URL');
    }

    if (!this.authKey) {
      throw new Error('API 认证密钥未配置，请在 .env 文件中设置 PLASMO_PUBLIC_API_AUTH_KEY');
    }

    const url = `${this.apiBaseUrl}/wiki/blacklist`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SYNC_TIMEOUT);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': this.authKey
        },
        body: JSON.stringify({
          type: ['文本', '链接'],
          supplierCode: supplierCode  // 传递平台key作为服务商编码
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API 请求失败: ${response.status} ${response.statusText}`);
      }

      const data: AplusResponseWikiBlackListList = await response.json();

      if (data.code !== 0 && data.code !== 200) {
        throw new Error(`API 返回错误: ${data.message}`);
      }

      // 转换云端数据格式
      const cloudWords: CloudWord[] = data.body.list.map(item => ({
        id: item.id,
        keyword: item['关键字'],
        supplierCode: item['平台'],
        type: item['类型']
      }));

      return cloudWords;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('同步超时，请检查网络连接');
        }
        throw error;
      }
      throw new Error('未知错误');
    }
  }

  /**
   * 同步所有预设平台的敏感词
   * 依次请求每个平台的敏感词并合并结果
   */
  async syncAllPlatforms(): Promise<{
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
        const words = await this.fetchCloudWordsByPlatform(platform);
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
  async fetchCloudWords(): Promise<CloudWord[]> {
    const result = await this.syncAllPlatforms();
    return result.platformResults.flatMap(p => p.words);
  }

  /**
   * 执行同步操作（兼容旧方法）
   * @deprecated 请使用 syncAllPlatforms 方法
   * @returns 同步结果
   */
  async syncWords(): Promise<SyncResult> {
    try {
      const result = await this.syncAllPlatforms();
      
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
}

export const cloudSyncService = new CloudSyncService();
