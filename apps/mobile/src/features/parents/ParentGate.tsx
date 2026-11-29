import { useEffect, type ReactNode } from 'react';

import { ErrorView, LoadingView } from '@/components/ui';

import { LinkFirstChild } from './LinkFirstChild';
import { useChildStore } from './childStore';
import { useChildren } from './parents.api';

/**
 * Parent app: every screen shows a child, so pick one before rendering anything
 * (also on a deep link or web refresh straight into a screen like /sessions).
 * With no child linked yet, ask for a code first.
 */
export function ParentGate({ children: content }: { children: ReactNode }) {
  const children = useChildren();
  const childId = useChildStore((s) => s.childId);
  const setChildId = useChildStore((s) => s.setChildId);
  const list = children.data;
  const selected = list?.some((c) => c.id === childId) ?? false;

  // Show the first child until the parent picks another (or after one is removed).
  useEffect(() => {
    if (list && !selected) setChildId(list[0]?.id ?? null);
  }, [list, selected, setChildId]);

  if (children.isPending) return <LoadingView />;
  if (children.isError)
    return <ErrorView error={children.error} onRetry={() => void children.refetch()} />;
  if (!children.data.length) return <LinkFirstChild />;
  // Screens read the selected child from the store: wait until it is set.
  if (!selected) return <LoadingView />;
  return content;
}
