import type { ReactNode } from 'react';

export function ToolLeadSentence({ children }: { children: ReactNode }) {
  return (
    <p className="text-lg font-medium leading-relaxed text-foreground" data-citation="lead">
      {children}
    </p>
  );
}