import React from "react";

interface Props { children: string; className?: string; }

export function MarkdownText({ children, className = "" }: Props) {
  const html = React.useMemo(() => renderMarkdown(children || ""), [children]);
  return <div className={`md ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

function renderMarkdown(text: string): string {
  let html = text
    // Code blocks first
    .replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) =>
      `<pre><code class="lang-${lang || ''}">${escHtml(code.trim())}</code></pre>`)
    // Inline code
    .replace(/`([^`\n]+)`/g, (_, c) => `<code>${escHtml(c)}</code>`)
    // Headings
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    // Bold + italic
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    // Blockquote
    .replace(/^> (.+)$/gm, "<blockquote>$1</blockquote>")
    // HR
    .replace(/^---$/gm, "<hr>")
    // Unordered list
    .replace(/^[\-\*] (.+)$/gm, "<li>$1</li>")
    // Ordered list
    .replace(/^\d+\. (.+)$/gm, "<li>$1</li>")
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    // Paragraphs (double newlines → paragraph break)
    .replace(/\n\n+/g, "</p><p>")
    // Single newlines in non-block context → <br>
    .replace(/(?<!>)\n(?!<)/g, "<br>")
    // Wrap list items
    .replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>");

  // Wrap in paragraph if no block elements
  if (!html.match(/^<(h[1-6]|ul|ol|pre|blockquote|p|hr)/)) {
    html = `<p>${html}</p>`;
  }
  // Collapse redundant adjacent ul tags
  html = html.replace(/<\/ul>\s*<ul>/g, "");
  return html;
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
