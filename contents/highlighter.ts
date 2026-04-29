import { DEFAULT_HIGHLIGHT_COLOR, HIGHLIGHT_CLASS_NAME } from "~constants"

export class Highlighter {
  private color: string
  private className: string
  private activeBackgroundColor = "#f97316"
  private activeTextColor = "#fff"
  private activeBorderColor = "#c2410c"
  private activeShadow = "0 0 0 3px rgba(249, 115, 22, 0.32)"
  private activeHighlightIndex = -1

  constructor(
    color: string = DEFAULT_HIGHLIGHT_COLOR,
    className: string = HIGHLIGHT_CLASS_NAME
  ) {
    this.color = color
    this.className = className
  }

  highlightTextNode(textNode: Text, pattern: RegExp): number {
    if (!textNode.parentElement) {
      return 0
    }

    const text = textNode.textContent || ""
    const matches: Array<{ start: number; end: number; text: string }> = []

    let match
    const tempPattern = new RegExp(pattern.source, pattern.flags)

    while ((match = tempPattern.exec(text)) !== null) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0]
      })

      if (match.index === tempPattern.lastIndex) {
        tempPattern.lastIndex++
      }
    }

    if (matches.length === 0) {
      return 0
    }

    const parent = textNode.parentElement
    const fragments: Array<string | Node> = []
    let lastIndex = 0

    for (const m of matches) {
      if (m.start > lastIndex) {
        fragments.push(text.slice(lastIndex, m.start))
      }
      fragments.push(this.createHighlightElement(m.text))
      lastIndex = m.end
    }

    if (lastIndex < text.length) {
      fragments.push(text.slice(lastIndex))
    }

    const fragment = document.createDocumentFragment()
    for (const f of fragments) {
      fragment.appendChild(
        typeof f === "string" ? document.createTextNode(f) : f
      )
    }

    parent.insertBefore(fragment, textNode)
    parent.removeChild(textNode)

    return matches.length
  }

  private createHighlightElement(text: string): HTMLElement {
    const mark = document.createElement("mark")
    mark.textContent = text
    mark.className = this.className
    mark.setAttribute("data-sensitive-highlight", "true")
    mark.setAttribute("data-sensitive-word", text)
    mark.setAttribute("data-sensitive-word-normalized", text.toLowerCase())
    this.applyBaseStyles(mark)
    return mark
  }

  navigateHighlights(direction: "prev" | "next") {
    const highlights = this.getHighlights()
    if (highlights.length === 0) {
      this.resetNavigation()
      return null
    }

    const step = direction === "next" ? 1 : -1
    const nextIndex =
      this.activeHighlightIndex === -1
        ? direction === "next"
          ? 0
          : highlights.length - 1
        : (this.activeHighlightIndex + step + highlights.length) %
          highlights.length

    return this.focusHighlightAt(nextIndex, highlights)
  }

  resetNavigation() {
    this.activeHighlightIndex = -1
    this.clearActiveHighlight()
    return {
      word: null,
      index: 0,
      total: this.getHighlights().length
    }
  }

  clearActiveHighlight(): void {
    const activeHighlights = document.querySelectorAll<HTMLElement>(
      `[data-sensitive-active="true"]`
    )

    activeHighlights.forEach((highlight) => {
      highlight.removeAttribute("data-sensitive-active")
      this.applyBaseStyles(highlight)
    })
  }

  private focusHighlightAt(index: number, highlights = this.getHighlights()) {
    const target = highlights[index]
    if (!target) {
      return null
    }

    this.clearActiveHighlight()
    this.activeHighlightIndex = index
    target.setAttribute("data-sensitive-active", "true")
    this.applyActiveStyles(target)
    target.scrollIntoView()

    return {
      word: target.getAttribute("data-sensitive-word"),
      index: index + 1,
      total: highlights.length
    }
  }

  private getHighlights(): HTMLElement[] {
    return Array.from(
      document.querySelectorAll<HTMLElement>(`[data-sensitive-highlight="true"]`)
    )
  }

  private applyBaseStyles(mark: HTMLElement) {
    mark.style.backgroundColor = this.color
    mark.style.color = "#5f3200"
    mark.style.padding = "1px 4px"
    mark.style.borderRadius = "3px"
    mark.style.fontWeight = "700"
    mark.style.boxShadow = "0 0 0 1px rgba(217, 119, 6, 0.18)"
    mark.style.border = "1px solid #f59e0b"
    mark.style.transform = "translateY(0)"
  }

  private applyActiveStyles(mark: HTMLElement) {
    mark.style.backgroundColor = this.activeBackgroundColor
    mark.style.color = this.activeTextColor
    mark.style.border = `1px solid ${this.activeBorderColor}`
    mark.style.boxShadow = this.activeShadow
    mark.style.transform = "translateY(-1px)"
  }

  clearHighlights(container: Element = document.body): void {
    this.resetNavigation()
    const highlights = container.querySelectorAll(
      `[data-sensitive-highlight="true"]`
    )
    highlights.forEach((highlight) => {
      const parent = highlight.parentElement
      if (parent) {
        parent.replaceChild(
          document.createTextNode(highlight.textContent || ""),
          highlight
        )
        parent.normalize()
      }
    })
  }
}
