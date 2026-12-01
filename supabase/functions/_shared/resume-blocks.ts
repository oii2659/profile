/** Files use a block tree. The rich-text editor and print views work with page HTML. */
export interface ResumeBlock {
  tag: string
  class?: string
  start?: string
  children?: ResumeBlock[]
  text?: string
  html?: string
}

export function renderBlocks(value: unknown, depth = 0): string {
  if (!Array.isArray(value) || depth > 40) throw new Error('正文分块格式不正确')
  return value.map((block: ResumeBlock) => {
    if (!block || typeof block !== 'object') throw new Error('正文块无效')
    if (block.tag === 'fragment' && typeof block.html === 'string') return block.html
    if (!['section', 'div', 'ul', 'ol', 'li', 'h2', 'h3', 'p'].includes(block.tag)) throw new Error('未知的正文块')
    const style = block.class ?? ''
    const start = block.start ?? ''
    if (!/^[a-zA-Z0-9 _-]*$/.test(style) || !/^-?\d+$|^$/.test(start)) throw new Error('正文块属性无效')
    if ([block.children, block.text, block.html].filter(v => v !== undefined).length !== 1) throw new Error('正文块需要一个内容字段')
    let content: string
    if (block.children !== undefined) content = renderBlocks(block.children, depth + 1)
    else if (typeof block.text === 'string') content = block.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    else if (typeof block.html === 'string') content = block.html
    else throw new Error('正文块内容无效')
    const attributes = (style ? ' class="' + style + '"' : '') + (start ? ' start="' + start + '"' : '')
    return '<' + block.tag + attributes + '>' + content + '</' + block.tag + '>'
  }).join('')
}

/** Both DOM adapters preserve rich inline markup and split structural elements. */
export interface BlockReader<N> {
  tag(node: N): string
  attr(node: N, key: string): string | undefined
  children(node: N): N[]
  outer(node: N): string
  text(node: N): string
}
export function readBlocks<N>(nodes: N[], reader: BlockReader<N>): ResumeBlock[] {
  const blocks: ResumeBlock[] = []
  for (const node of nodes) {
    const tag = reader.tag(node)
    const outer = reader.outer(node)
    if (!outer.trim()) continue
    if (!['section', 'div', 'ul', 'ol', 'li', 'p', 'h2', 'h3'].includes(tag)) {
      blocks.push({ tag: 'fragment', html: outer })
      continue
    }
    const block: ResumeBlock = { tag }
    const style = reader.attr(node, 'class')
    const start = reader.attr(node, 'start')
    if (style) block.class = style
    if (tag === 'ol' && start) block.start = start
    const children = reader.children(node)
    if (['section', 'ol', 'ul'].includes(tag) || children.some(child => ['p', 'ol', 'ul', 'section'].includes(reader.tag(child)))) {
      block.children = readBlocks(children, reader)
    } else if (children.every(child => reader.tag(child) === '#text')) {
      block.text = reader.text(node)
    } else {
      block.html = children.map(child => reader.outer(child)).join('')
    }
    blocks.push(block)
  }
  return blocks
}
