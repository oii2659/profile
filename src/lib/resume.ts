import DOMPurify from 'dompurify'
import qrCodeUrl from '../assets/qrcode.png'
import source from '../data/resume.json'
import { readBlocks } from '../../supabase/functions/_shared/resume-blocks'
import { resumeClasses, resumeTags, validateResume, type ResumeDocument } from '../../supabase/functions/_shared/resume'
export type { ResumeDocument, ResumeProfile } from '../../supabase/functions/_shared/resume'
export { validateResume } from '../../supabase/functions/_shared/resume'
export const publishedResume = validateResume(source)

export function structuredSource(doc: ResumeDocument) {
  const pages = doc.pages.map(page => {
    const root = document.createElement('template')
    root.innerHTML = page.html
    return { blocks: readBlocks<Node>(Array.from(root.content.childNodes), {
      tag: node => node instanceof Element ? node.localName : '#text',
      attr: (node, key) => node instanceof Element ? node.getAttribute(key) ?? undefined : undefined,
      children: node => Array.from(node.childNodes),
      text: node => node.textContent ?? '',
      outer: node => {
        if (node instanceof Element) return node.outerHTML
        const wrapper = document.createElement('div')
        wrapper.append(node.cloneNode(true))
        return wrapper.innerHTML
      },
    }) }
  })
  return { ...doc, schemaVersion: 2, pages }
}

export function cleanResumeHtml(html: string, renderAssets = false): string {
  const fragment = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: resumeTags,
    ALLOWED_ATTR: ['class', 'href', 'target', 'rel', 'src', 'alt', 'start'],
    ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false, RETURN_DOM_FRAGMENT: true,
  })
  fragment.querySelectorAll('[class]').forEach(el => {
    const classes = [...el.classList].filter(value => resumeClasses.includes(value))
    if (classes.length) el.setAttribute('class', classes.join(' '))
    else el.removeAttribute('class')
  })
  fragment.querySelectorAll('img').forEach(img => {
    if (img.getAttribute('src') !== 'qrcode') img.remove()
    else if (renderAssets) img.src = qrCodeUrl
  })
  fragment.querySelectorAll('a').forEach(a => {
    a.setAttribute('rel', 'noopener noreferrer')
    if (a.getAttribute('target') !== '_blank') a.removeAttribute('target')
  })
  const container = document.createElement('div')
  container.append(fragment)
  return container.innerHTML
}
