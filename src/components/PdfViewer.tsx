"use client";

import { useAppStore } from "@/lib/store";
import { getDocumentUrl } from "@/lib/api";
import { FileText } from "lucide-react";

export default function PdfViewer({ documentId }: { documentId: string }) {
  const document = useAppStore(s => s.documents.find(d => d.id === documentId));
  
  if (!documentId) return null;

  return (
    <div className="pdf-viewer my-4 overflow-hidden rounded-md border" style={{ borderColor: 'var(--border)' }}>
      {document ? (
        <div className="px-3 py-2 border-b flex items-center gap-2" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
          <FileText size={14} className="text-red-500" />
          <span className="text-xs font-semibold flex-1 truncate" style={{ color: 'var(--text-primary)' }}>{document.filename}</span>
          <span className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>PDF Document</span>
        </div>
      ) : null}
      <iframe 
        src={getDocumentUrl(documentId)}
        className="w-full border-0"
        style={{ height: '600px', background: 'var(--bg-tertiary)' }}
        title={document?.filename || "PDF Document"}
      />
    </div>
  );
}
