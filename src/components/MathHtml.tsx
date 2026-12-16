import { useMemo } from 'react';
import katex from 'katex';

interface MathHtmlProps {
  content?: string | null;
}

function renderLatexSegments(raw: string): string {
  if (!raw) return '';

  // Handle display math $$...$$ and \[...\]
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

  // Handle inline math \(...\) and $...$
  out = out.replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => {
    try {
      return katex.renderToString(tex, { displayMode: false, throwOnError: false });
    } catch {
      return tex;
    }
  });

  out = out.replace(/\$([^$\n]{1,160}?)\$/g, (_, tex) => {
    try {
      return katex.renderToString(tex, { displayMode: false, throwOnError: false });
    } catch {
      return tex;
    }
  });

  return out;
}

export function MathHtml({ content }: MathHtmlProps) {
  const html = useMemo(() => renderLatexSegments(content || ''), [content]);
  return <div className="olm-math-html" dangerouslySetInnerHTML={{ __html: html }} />;
}
