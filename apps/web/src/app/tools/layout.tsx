import type { ReactNode } from 'react';
import { ToolsSubNav } from '@/components/tools/tools-sub-nav';

export default function ToolsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <ToolsSubNav />
      <div className="mt-8">{children}</div>
    </div>
  );
}