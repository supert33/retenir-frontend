import { useState, useEffect } from "react";
import MDEditor from "@uiw/react-md-editor";
import "@uiw/react-markdown-preview/markdown.css";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.css";
import "katex/dist/contrib/mhchem.mjs";
import mermaid from "mermaid";
import { useAppStore } from "@/lib/store";

export const extractText = (node: any): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node && node.props && node.props.children) return extractText(node.props.children);
  return "";
};

export const MermaidPreview = ({ code }: { code: string }) => {
  const [svgStr, setSvgStr] = useState("");
  const theme = useAppStore((s) => s.settings.theme);

  useEffect(() => {
    mermaid.initialize({ 
      startOnLoad: false, 
      theme: theme === "light" ? "dark" : "default" 
    });
    const renderChart = async () => {
      try {
        const id = `mermaid-${crypto.randomUUID()}`;
        const { svg } = await mermaid.render(id, code);
        setSvgStr(svg);
      } catch (err) {
        setSvgStr(`<pre class="text-red-500">${String(err)}</pre>`);
      }
    };
    renderChart();
  }, [code, theme]);
  return <div dangerouslySetInnerHTML={{ __html: svgStr }} />;
};

export default function MarkdownRenderer({ content, style, className }: { content: string; style?: React.CSSProperties; className?: string }) {
  return (
    <div className={`markdown-preview ${className || ""}`} style={style}>
      <MDEditor.Markdown
        source={content || ""}
        style={{
          backgroundColor: "transparent",
          color: "inherit",
          ...style
        }}
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          code: ({ inline, className, children, ...props }: any) => {
            const match = /language-(\w+)/.exec(className || "");
            if (!inline && match && match[1] === "mermaid") {
              return <MermaidPreview code={extractText(children).replace(/\n$/, "")} />;
            }
            return <code className={className} {...props}>{children}</code>;
          }
        }}
      />
    </div>
  );
}
