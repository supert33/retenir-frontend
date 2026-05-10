import { useState, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { getDocumentUrl } from "@/lib/api";
import { FileText, Loader2 } from "lucide-react";

export default function PdfViewer({ documentId }: { documentId: string }) {
  const document = useAppStore(s => s.documents.find(d => d.id === documentId));
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (documentId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(true);
      getDocumentUrl(documentId).then(setUrl).finally(() => setLoading(false));
    }
  }, [documentId]);

  if (!documentId) return null;

  return (
    <div className="pdf-viewer my-4 overflow-hidden rounded-md border" style={{ borderColor: 'var(--border)' }}>
      {document ? (
        <div className="px-3 py-2 border-b flex items-center gap-2" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
          <FileText size={14} className="text-red-500" />
          <span className="text-xs font-semibold flex-1 truncate" style={{ color: 'var(--text-primary)' }}>{document.filename}</span>
          <span className="text-micro font-display font-bold uppercase font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>PDF Document</span>
        </div>
      ) : null}
      <div className="relative" style={{ height: '600px', background: 'var(--bg-tertiary)' }}>
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" style={{ color: 'var(--text-muted)' }} />
          </div>
        ) : url ? (
          <iframe 
            src={url}
            className="w-full h-full border-0"
            title={document?.filename || "PDF Document"}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Failed to load PDF URL
          </div>
        )}
      </div>
    </div>
  );
}
