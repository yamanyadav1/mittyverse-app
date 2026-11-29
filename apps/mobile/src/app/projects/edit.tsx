import { useLocalSearchParams } from 'expo-router';

import { ErrorView, LoadingView, Screen } from '@/components/ui';
import { ProjectForm } from '@/features/projects/ProjectForm';
import { useProject } from '@/features/projects/projects.api';

export default function EditProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useProject(id);
  if (q.isPending)
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen>
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      </Screen>
    );
  // Keyed so the form starts from the saved project each time it opens.
  return <ProjectForm key={q.data.id} project={q.data} />;
}
