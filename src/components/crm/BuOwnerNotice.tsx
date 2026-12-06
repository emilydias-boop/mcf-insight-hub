import { AlertTriangle } from 'lucide-react';
import { buOwnerNotices, type BuOwnerOption } from '@/hooks/useBuOwnerOptions';

export function BuOwnerNotice({ options }: { options: BuOwnerOption[] | undefined }) {
  const notes = buOwnerNotices(options);
  if (notes.length === 0) return null;
  return (
    <div className="space-y-1">
      {notes.map((n) => (
        <div key={n} className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 p-2 rounded">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{n}</span>
        </div>
      ))}
    </div>
  );
}
