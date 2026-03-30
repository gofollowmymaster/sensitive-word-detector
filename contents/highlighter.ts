import { DEFAULT_HIGHLIGHT_COLOR, HIGHLIGHT_CLASS_NAME } from "~constants"

export class Highlighter {
  private color: string
  private className: string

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
    mark.style.backgroundColor = this.color
    mark.style.color = "#fff"
    mark.style.padding = "1px 2px"
    mark.style.borderRadius = "2px"
    mark.style.fontWeight = "bold"
    mark.setAttribute("data-sensitive-highlight", "true")
    return mark
  }

  clearHighlights(container: Element = document.body): void {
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
