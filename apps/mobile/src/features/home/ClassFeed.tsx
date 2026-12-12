import type { ReactNode } from 'react';

import { ErrorView, LoadingView } from '@/components/ui';
import { useLessons } from '@/features/lessons/lessons.api';

import { ClassHero, RecentClasses, pickFeatured, useNow } from './HomeParts';
import { TodaysWork } from './TodaysWork';

/** Today's class, today's work and recent classes (student home and parent home). */
export function ClassFeed({ emptyContent }: { emptyContent?: ReactNode }) {
  const lessons = useLessons();
  const now = useNow();

  if (lessons.isPending) return <LoadingView />;
  if (lessons.isError)
    return <ErrorView error={lessons.error} onRetry={() => void lessons.refetch()} />;
  if (!lessons.data.length && emptyContent) return <>{emptyContent}</>;

  const featured = pickFeatured(lessons.data, now);
  const recent = lessons.data.filter((l) => l.id !== featured?.id);
  return (
    <>
      {featured ? <ClassHero lesson={featured} now={now} /> : null}
      <TodaysWork lesson={featured} />
      <RecentClasses
        lessons={recent}
        hasMore={lessons.hasNextPage}
        loadingMore={lessons.isFetchingNextPage}
        onLoadMore={() => void lessons.fetchNextPage()}
      />
    </>
  );
}
