import * as Linking from 'expo-linking';
import { View } from 'react-native';

import { AppText, Button, Card, Chip } from '@/components/ui';
import { useAppTheme } from '@/theme';
import type { Project } from '@/types/models';

export function ProjectCard({ project }: { project: Project }) {
  const { spacing } = useAppTheme();
  return (
    <Card style={{ gap: spacing.sm }}>
      <AppText variant="heading">{project.title}</AppText>
      <AppText muted numberOfLines={4}>
        {project.description}
      </AppText>
      {project.techStack.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {project.techStack.map((t) => (
            <Chip key={t} label={t} tone="primary" />
          ))}
        </View>
      ) : null}
      {project.repoUrl || project.demoUrl ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {project.demoUrl ? (
            <Button
              title="Demo"
              icon="open-outline"
              variant="outline"
              onPress={() => void Linking.openURL(project.demoUrl!)}
            />
          ) : null}
          {project.repoUrl ? (
            <Button
              title="Code"
              icon="logo-github"
              variant="ghost"
              onPress={() => void Linking.openURL(project.repoUrl!)}
            />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
