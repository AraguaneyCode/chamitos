import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renders CMS Markdown. Raw HTML is not allowed (react-markdown escapes it by default). */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-kidloo space-y-4 leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-foreground [&_strong]:text-foreground [&_table]:w-full [&_td]:border-b [&_td]:border-border [&_td]:py-2 [&_th]:border-b-2 [&_th]:border-border [&_th]:py-2 [&_th]:text-left [&_th]:text-foreground [&_ul]:list-disc [&_ul]:pl-6">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
