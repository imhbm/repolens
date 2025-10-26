import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { CodeBlock } from "./CodeBlock";

interface MarkdownViewerProps {
  content: string;
  title?: string;
  onExport?: () => void;
}

export function MarkdownViewer({ content, title, onExport }: MarkdownViewerProps) {
  const renderMarkdown = (md: string) => {
    const lines = md.split('\n');
    const elements: JSX.Element[] = [];
    let inCodeBlock = false;
    let codeContent = '';
    let codeLang = '';

    lines.forEach((line, index) => {
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          elements.push(
            <CodeBlock 
              key={index} 
              code={codeContent.trim()} 
              language={codeLang}
            />
          );
          codeContent = '';
          codeLang = '';
          inCodeBlock = false;
        } else {
          codeLang = line.slice(3).trim();
          inCodeBlock = true;
        }
      } else if (inCodeBlock) {
        codeContent += line + '\n';
      } else if (line.startsWith('# ')) {
        elements.push(<h1 key={index} className="text-4xl font-semibold mb-4 mt-8">{line.slice(2)}</h1>);
      } else if (line.startsWith('## ')) {
        elements.push(<h2 key={index} className="text-2xl font-semibold mb-3 mt-6">{line.slice(3)}</h2>);
      } else if (line.startsWith('### ')) {
        elements.push(<h3 key={index} className="text-lg font-medium mb-2 mt-4">{line.slice(4)}</h3>);
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        elements.push(<li key={index} className="ml-6 mb-1">{line.slice(2)}</li>);
      } else if (line.trim()) {
        elements.push(<p key={index} className="mb-4 leading-relaxed">{line}</p>);
      }
    });

    return elements;
  };

  return (
    <div className="space-y-4" data-testid="markdown-viewer">
      {(title || onExport) && (
        <div className="flex items-center justify-between">
          {title && <h2 className="text-2xl font-semibold" data-testid="text-doc-title">{title}</h2>}
          {onExport && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onExport}
              data-testid="button-export-doc"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          )}
        </div>
      )}
      <Card className="p-6">
        <div className="prose prose-slate max-w-none">
          {renderMarkdown(content)}
        </div>
      </Card>
    </div>
  );
}
