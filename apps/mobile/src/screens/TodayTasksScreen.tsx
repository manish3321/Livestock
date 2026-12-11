import { ScrollView, StyleSheet } from 'react-native';
import { AppShell } from '../components/AppShell';
import { TodayTasks } from '../components/TodayTasks';
import { color } from '../theme/tokens';

/** Bottom-tab home for open work — overdue / today / tomorrow. */
export function TodayTasksScreen() {
  return (
    <AppShell module="inbox">
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TodayTasks />
      </ScrollView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 14,
    paddingBottom: 28,
    backgroundColor: color.surfaceSubtle,
    flexGrow: 1,
  },
});
