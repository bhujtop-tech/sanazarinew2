import * as React from 'react';
import { cn } from '@/lib/utils';

// One heading style for every home section, so titles and spacing stay consistent.
export function SectionHeader({
  title,
  sub,
  action,
  className,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-end justify-between gap-4 px-4 md:px-0', className)}>
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight md:text-4xl">{title}</h2>
        {sub && <p className="mt-1 text-sm text-muted-foreground md:mt-2 md:text-base">{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
