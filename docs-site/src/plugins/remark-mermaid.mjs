/**
 * Turns ```mermaid code blocks into <pre class="mermaid"> so they are drawn
 * as diagrams in the browser (see MarkdownContent.astro) instead of being
 * shown as code. GitHub draws the same blocks natively, so the source files
 * need nothing special.
 */
const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default function remarkMermaid() {
  const walk = (node) => {
    if (!node.children) return;
    node.children = node.children.map((child) =>
      child.type === "code" && child.lang === "mermaid"
        ? { type: "html", value: `<pre class="mermaid not-content">${escapeHtml(child.value)}</pre>` }
        : (walk(child), child),
    );
  };
  return (tree) => walk(tree);
}
