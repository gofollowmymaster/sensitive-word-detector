import type { Platform } from "~types"

export class DomainMatcher {
  /**
   * 检查域名是否匹配模式（支持通配符 *）
   * @param domain 实际域名，如 "item.taobao.com"
   * @param pattern 匹配模式，如 "*.taobao.com" 或 "taobao.com"
   * @returns 是否匹配
   */
  static matches(domain: string, pattern: string): boolean {
    // 标准化域名（移除协议、路径等）
    const normalizedDomain = this.normalizeDomain(domain)
    const normalizedPattern = this.normalizeDomain(pattern)

    // 完全匹配
    if (normalizedDomain === normalizedPattern) {
      return true
    }

    // 通配符匹配
    if (normalizedPattern.includes("*")) {
      // 将通配符模式转换为正则表达式
      const regexPattern = normalizedPattern
        .replace(/\./g, "\\.") // 转义点号
        .replace(/\*/g, ".*") // 将 * 转换为 .*

      const regex = new RegExp(`^${regexPattern}$`, "i")
      return regex.test(normalizedDomain)
    }

    // 子域名匹配：如果模式是 example.com，应该匹配 www.example.com
    if (normalizedDomain.endsWith("." + normalizedPattern)) {
      return true
    }

    return false
  }

  /**
   * 标准化域名（移除协议、端口、路径等）
   */
  static normalizeDomain(domain: string): string {
    if (!domain) return ""

    // 移除协议
    let normalized = domain.replace(/^(https?:\/\/)/i, "")

    // 移除路径、查询参数、锚点
    normalized = normalized.split("/")[0]
    normalized = normalized.split("?")[0]
    normalized = normalized.split("#")[0]

    // 移除端口
    normalized = normalized.split(":")[0]

    // 转换为小写
    return normalized.toLowerCase().trim()
  }

  /**
   * 获取当前页面域名
   */
  static getCurrentDomain(): string {
    if (typeof window === "undefined") return ""
    return this.normalizeDomain(window.location.hostname)
  }

  /**
   * 查找匹配当前域名的平台
   * @param platforms 平台列表
   * @param currentDomain 当前域名
   * @returns 匹配的平台列表（只返回配置了域名且匹配的平台）
   */
  static findMatchingPlatforms(
    platforms: Platform[],
    currentDomain: string
  ): Platform[] {
    const normalizedCurrentDomain = this.normalizeDomain(currentDomain)

    // 只返回配置了域名且匹配的平台
    const platformsWithMatchingDomain = platforms.filter((platform) => {
      // 只考虑配置了域名的平台
      if (!platform.domains || platform.domains.length === 0) {
        return false
      }

      // 检查是否有任意一个域名匹配当前域名
      return platform.domains.some((domain) =>
        this.matches(normalizedCurrentDomain, domain)
      )
    })

    return platformsWithMatchingDomain
  }

  /**
   * 验证域名格式是否有效
   */
  static isValidDomain(domain: string): boolean {
    if (!domain || !domain.trim()) return false

    const normalized = this.normalizeDomain(domain)
    if (!normalized) return false

    // 支持通配符（任意位置），移除通配符及多余点号后验证
    const domainWithoutWildcard = normalized
      .replace(/\*/g, "")
      .replace(/\.{2,}/g, ".")
      .replace(/^\./, "")
      .replace(/\.$/, "")

    // 简单的域名格式验证
    // 允许：example.com, sub.example.com, *.example.com
    const domainRegex =
      /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i

    return domainRegex.test(domainWithoutWildcard)
  }

  /**
   * 格式化域名显示
   */
  static formatDomain(domain: string): string {
    return this.normalizeDomain(domain)
  }

  /**
   * 从URL中提取域名
   */
  static extractDomain(url: string): string | null {
    if (!url) return null
    try {
      const urlObj = new URL(url)
      return this.normalizeDomain(urlObj.hostname)
    } catch {
      // 如果URL解析失败，尝试直接标准化
      return this.normalizeDomain(url) || null
    }
  }
}
