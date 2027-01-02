import type { ReactNode } from 'react';
import { IntelSubNav } from '@/components/intelligence/intel-sub-nav';

export default function IntelligenceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <IntelSubNav />
      <div className="mt-8">{children}</div>
    </div>
  );
}