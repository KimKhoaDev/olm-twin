import { useMemo } from 'react';
import katex from 'katex';

interface MathHtmlProps {
  content?: string | null;
}

interface LexicalNode {
  type?: string;
  text?: string;
  format?: number | string;
  src?: string;
  altText?: string;
  url?: string;
  equation?: string;
  tex?: string;
  value?: string;
  inline?: boolean;
  tag?: string;
  listType?: string;
  children?: LexicalNode[];
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLatexSegments(raw: string): string {
  if (!raw) return '';

  let out = raw.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
    try {
      return katex.renderToString(tex, { displayMode: true, throwOnError: false });
    } catch {
      return tex;
    }
  });

  out = out.replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => {
    try {
      return katex.renderToString(tex, { displayMode: true, throwOnError: false });
    } catch {
      return tex;
    }
  });

  out = out.replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => {
    try {
      return katex.renderToString(tex, { displayMode: false, throwOnError: false });
    } catch {
      return tex;
    }
  });

  out = out.replace(/\$([^$\n]{1,200}?)\$/g, (_, tex) => {
    try {
      return katex.renderToString(tex, { displayMode: false, throwOnError: false });
    } catch {
      return tex;
    }
  });

  return out;
}

function renderLexicalNode(node: LexicalNode): string {
  if (!node || typeof node !== 'object') return '';
  const type = node.type || '';

  if (type === 'linebreak') {
    return '<br />';
  }

  if (type === 'image' && node.src) {
    return `<img src="${escapeHtml(node.src)}" alt="${escapeHtml(node.altText || '')}" />`;
  }

  if (type === 'equation' || type === 'math' || type === 'katex') {
    const tex = node.equation || node.tex || node.value || node.text || '';
    try {
      return katex.renderToString(tex, {
        displayMode: node.inline === false,
        throwOnError: false,
      });
    } catch {
      return escapeHtml(tex);
    }
  }

  if (typeof node.text === 'string' && (type === 'text' || type === 'extended-text' || !node.children)) {
    let html = renderLatexSegments(escapeHtml(node.text).replace(/\n/g, '<br />'));
    const fmt = typeof node.format === 'number' ? node.format : 0;
    if (fmt & 1) html = `<strong>${html}</strong>`;
    if (fmt & 2) html = `<em>${html}</em>`;
    if (fmt & 8) html = `<u>${html}</u>`;
    return html;
  }

  const inner = Array.isArray(node.children)
    ? node.children.map(renderLexicalNode).join('')
    : '';

  if (type === 'paragraph') {
    return inner ? `<p style="margin:0 0 6px;">${inner}</p>` : '<p style="margin:0 0 6px;">&nbsp;</p>';
  }
  if (type === 'heading') {
    const tag = node.tag && /^h[1-6]$/.test(node.tag) ? node.tag : 'h4';
    return `<${tag} style="margin:4px 0 6px;">${inner}</${tag}>`;
  }
  if (type === 'quote') {
    return `<blockquote style="margin:4px 0;padding-left:10px;border-left:3px solid var(--olm-primary);">${inner}</blockquote>`;
  }
  if (type === 'list') {
    const tag = node.listType === 'number' ? 'ol' : 'ul';
    return `<${tag} style="margin:4px 0;padding-left:18px;">${inner}</${tag}>`;
  }
  if (type === 'listitem') {
    return `<li>${inner}</li>`;
  }
  if (type === 'link' && node.url) {
    return `<a href="${escapeHtml(node.url)}" target="_blank" rel="noreferrer">${inner}</a>`;
  }

  return inner;
}

function parseContentToHtml(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as { root?: LexicalNode } | LexicalNode;
      if (parsed && typeof parsed === 'object') {
        const root = 'root' in parsed && parsed.root ? parsed.root : (parsed as LexicalNode);
        const rendered = renderLexicalNode(root);
        if (rendered.trim()) return rendered;
      }
    } catch {
      // Not valid JSON; fall back to HTML + KaTeX rendering
    }
  }

  return renderLatexSegments(raw);
}

export function MathHtml({ content }: MathHtmlProps) {
  const html = useMemo(() => parseContentToHtml(content || ''), [content]);
  return <div className="olm-math-html" dangerouslySetInnerHTML={{ __html: html }} />;
}
