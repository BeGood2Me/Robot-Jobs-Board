'use client';

import { useCallback, useState } from 'react';

export function CopyCodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers / non-secure contexts
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }, [code]);

  return (
    <div className="relative mt-4">
      <div className="flex items-center justify-end gap-2 border border-b-0 border-line bg-muted/40 px-3 py-2 rounded-t-lg">
        <span className="mr-auto text-xs font-medium text-muted">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="rounded-md border border-line bg-background px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-chip"
        >
          {copied ? 'Copied' : 'Copy code'}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-b-lg border border-line bg-muted/30 p-4 text-xs leading-relaxed">
        <code className="block whitespace-pre font-mono text-foreground">{code}</code>
      </pre>
    </div>
  );
}