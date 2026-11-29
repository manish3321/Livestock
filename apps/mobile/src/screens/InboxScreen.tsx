import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { PageResult, TaskDismissReason, TaskDto } from '@farm/contracts';
import { formatDateTime, hasPermission } from '@farm/contracts';
import { enqueueTaskComplete } from '../core/scan-round';
import { AppShell } from '../components/AppShell';
import { SmsPhoneCard } from '../components/SmsPhoneCard';
import {
  Button,
  Card,
  ChipRow,
  EmptyState,
  ErrorText,
  LoadingState,
  Muted,
  PageHeader,
  Txt,
} from '../components/ui';
import { useLocale } from '../locale/LocaleProvider';
import { useFarm } from '../state/FarmProvider';
import type { FarmStore } from '../core/store';
import { ApiError } from '../api/http-farm-api';
import { destFromActionPath } from '../lib/action-path';
import type { RootStackParamList } from '../navigation/types';
import { color, radius, space } from '../theme/tokens';

const DISMISS: TaskDismissReason[] = [
  'NOT_NEEDED',
  'ALREADY_DONE_OFFLINE',
  'ANIMAL_SOLD',
  'WRONG_ANIMAL',
  'OTHER',
];

/** Background sync bumps revision often — quiet refresh, don't thrash the list. */
const REFRESH_MS = 30_000;

type Tab = 'active' | 'done';

function priorityStyle(priority: TaskDto['priority']) {
  switch (priority) {
    case 'CRITICAL':
      return styles.prioCritical;
    case 'HIGH':
      return styles.prioHigh;
    case 'LOW':
      return styles.prioLow;
    default:
      return styles.prioNormal;
  }
}

/** Fill missing herd number from the local animal cache so meta doesn't flicker. */
function enrichTask(task: TaskDto, store: FarmStore): TaskDto {
  if (task.animalHerdNumber || !task.animalId) return task;
  const animal = store.animals.get(task.animalId);
  if (!animal?.shortNo && !animal?.name) return task;
  return {
    ...task,
    animalHerdNumber: task.animalHerdNumber ?? animal.shortNo ?? null,
    animalName: task.animalName ?? animal.name ?? null,
  };
}

function enrichList(rows: TaskDto[], store: FarmStore): TaskDto[] {
  return rows.map((row) => enrichTask(row, store));
}

export function InboxScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { api, store, persist, syncNow, revision, user } = useFarm();
  const { t, locale } = useLocale();
  const focused = useIsFocused();
  const [pendingChanges, setPendingChanges] = useState(0);
  const approver = user?.role ? hasPermission(user.role, 'changes:approve') : false;
  useFocusEffect(
    useCallback(() => {
      if (!approver) return;
      void api
        .get<{ count: number }>('/v1/change-requests/pending-count')
        .then((r) => setPendingChanges(r.count))
        .catch(() => undefined);
    }, [api, approver]),
  );
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('active');
  const [mineOnly, setMineOnly] = useState(false);
  const [dismissId, setDismissId] = useState<string | null>(null);
  const [muteOffer, setMuteOffer] = useState<TaskDto | null>(null);
  const inFlight = useRef(false);
  const lastLoadAt = useRef(0);

  const cachedOpen = useCallback(() => {
    const rows: TaskDto[] = [];
    for (const task of store.tasks.values()) {
      if (task.status !== 'PENDING' && task.status !== 'SNOOZED') continue;
      rows.push(enrichTask(task as unknown as TaskDto, store));
    }
    return rows;
  }, [store]);

  const load = useCallback(
    async (force: boolean) => {
      if (inFlight.current) return;
      if (!force && Date.now() - lastLoadAt.current < REFRESH_MS) return;
      inFlight.current = true;
      lastLoadAt.current = Date.now();

      // Seed from cache only when the list is empty — never overwrite a good API
      // paint with strip-down CachedTask rows (missing animalHerdNumber).
      if (tab === 'active') {
        const open = cachedOpen();
        setTasks((prev) => (prev.length > 0 ? prev : open));
        if (open.length === 0) setLoading(true);
      } else {
        setLoading(true);
      }

      try {
        if (tab === 'active') {
          const page = await api.listOpenTasks();
          const open = enrichList(
            page.items.filter((task) => task.status === 'PENDING' || task.status === 'SNOOZED'),
            store,
          );
          setTasks(open);
          // Mirror full DTO fields into the in-memory cache so a later quiet
          // refresh does not flash rows missing animalHerdNumber. Avoid persist()
          // here — it bumps revision and would re-enter this load.
          for (const task of open) {
            const prev = store.tasks.get(task.id);
            store.tasks.set(task.id, {
              ...(prev ?? {}),
              id: task.id,
              animalId: task.animalId,
              animalHerdNumber: task.animalHerdNumber ?? prev?.animalHerdNumber ?? null,
              animalName: task.animalName ?? prev?.animalName ?? null,
              type: task.type,
              titleEn: task.titleEn,
              titleNp: task.titleNp,
              dueAt: task.dueAt,
              priority: task.priority,
              status: task.status,
              assignedToId: task.assignedToId,
              actionPath: task.actionPath,
              batchId: task.batchId,
            });
          }
        } else {
          const [done, dismissed] = await Promise.all([
            api.get<PageResult<TaskDto>>('/v1/tasks?page=1&pageSize=80&status=DONE'),
            api.get<PageResult<TaskDto>>('/v1/tasks?page=1&pageSize=80&status=DISMISSED'),
          ]);
          setTasks(enrichList([...done.items, ...dismissed.items], store));
        }
        setError(null);
      } catch {
        if (tab === 'active') {
          setTasks((prev) => (prev.length > 0 ? prev : cachedOpen()));
        } else {
          setTasks(
            enrichList(
              [...store.tasks.values()].filter(
                (task) => task.status === 'DONE' || task.status === 'DISMISSED',
              ) as unknown as TaskDto[],
              store,
            ),
          );
        }
        setError(t('native.offline'));
      } finally {
        inFlight.current = false;
        setLoading(false);
      }
    },
    [api, cachedOpen, store, t, tab],
  );

  useFocusEffect(
    useCallback(() => {
      void load(true);
    }, [load]),
  );

  useEffect(() => {
    if (focused) void load(false);
  }, [focused, load, revision]);

  const items = useMemo(() => {
    if (!mineOnly || !user?.id) return tasks;
    return tasks.filter((task) => task.assignedToId === user.id);
  }, [mineOnly, tasks, user?.id]);

  const openTask = (task: TaskDto) => {
    const dest =
      destFromActionPath(task.actionPath) ??
      (task.animalId
        ? { name: 'AnimalDetail' as const, params: { id: task.animalId } }
        : task.batchId
          ? { name: 'BatchDetail' as const, params: { id: task.batchId } }
          : null);
    if (!dest) return;
    const nav = navigation as { navigate: (name: string, params?: object) => void };
    nav.navigate(dest.name, dest.params);
  };

  const dropLocalTask = (taskId: string) => {
    store.tasks.delete(taskId);
    persist();
    setTasks((prev) => prev.filter((row) => row.id !== taskId));
  };

  const complete = async (task: TaskDto) => {
    dropLocalTask(task.id);
    try {
      await api.completeTask(task.id, { byScan: false });
      await load(true);
    } catch (err) {
      enqueueTaskComplete(store, task.id, { byScan: false });
      persist();
      if (err instanceof ApiError && err.status === 0) setError(t('native.offline'));
      else setError(err instanceof Error ? err.message : t('login.serverUnreachable'));
      void syncNow();
      await load(true);
    }
  };

  const snooze = async (task: TaskDto, preset: '1h' | '1d' | '1w') => {
    try {
      await api.patch(`/v1/tasks/${task.id}/snooze`, { preset });
      await load(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'));
    }
  };

  const dismissWith = async (task: TaskDto, reason: TaskDismissReason) => {
    dropLocalTask(task.id);
    setDismissId(null);
    try {
      const row = await api.patch<TaskDto>(`/v1/tasks/${task.id}/dismiss`, { reason });
      if (row.offerMute) setMuteOffer(row);
      await load(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'));
      await load(true);
    }
  };

  const mute = async (task: TaskDto) => {
    try {
      await api.post('/v1/notifications/preferences', { taskType: task.type, muted: true });
      setMuteOffer(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'));
    }
  };

  const scanRequired = (task: TaskDto) =>
    task.type === 'APPLY_MARKER' || task.type === 'REMOVE_MARKER';

  return (
    <AppShell module="inbox">
      <PageHeader title={t('inbox.title')} subtitle={t('inbox.subtitle')} />
      <View style={{ paddingHorizontal: 16, marginBottom: 8 }}>
        <Button
          label={pendingChanges > 0 ? `${t('approvals.title')} (${pendingChanges})` : t('approvals.title')}
          variant={pendingChanges > 0 ? 'urgent' : 'secondary'}
          block
          onPress={() => navigation.navigate('Approvals')}
        />
      </View>
      <SmsPhoneCard />

      <View style={styles.tabs} accessibilityRole="tablist">
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'active' }}
          onPress={() => setTab('active')}
          style={[styles.tab, tab === 'active' && styles.tabOn]}
        >
          <Txt weight="semibold" style={tab === 'active' ? styles.tabTextOn : styles.tabText}>
            {t('inbox.tabActive')}
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === 'done' }}
          onPress={() => setTab('done')}
          style={[styles.tab, tab === 'done' && styles.tabOn]}
        >
          <Txt weight="semibold" style={tab === 'done' ? styles.tabTextOn : styles.tabText}>
            {t('inbox.tabCompleted')}
          </Txt>
        </Pressable>
      </View>

      <Pressable
        onPress={() => setMineOnly((v) => !v)}
        style={styles.filter}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: mineOnly }}
      >
        <View style={[styles.check, mineOnly && styles.checkOn]}>
          {mineOnly ? <Txt style={styles.checkMark}>✓</Txt> : null}
        </View>
        <Txt style={styles.filterLabel}>{t('inbox.mineOnly')}</Txt>
      </Pressable>

      {error ? <ErrorText message={error} /> : null}
      {muteOffer ? (
        <Card style={styles.mute}>
          <Txt>{t('inbox.muteOffer')}</Txt>
          <ChipRow>
            <Button label={t('inbox.mute')} onPress={() => void mute(muteOffer)} />
            <Button label={t('inbox.keep')} variant="ghost" onPress={() => setMuteOffer(null)} />
          </ChipRow>
        </Card>
      ) : null}
      {loading && items.length === 0 ? <LoadingState /> : null}
      <FlatList
        style={styles.listFlex}
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={!loading ? <EmptyState message={t('inbox.empty')} /> : null}
        initialNumToRender={10}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews
        renderItem={({ item }) => (
          <View style={[styles.card, priorityStyle(item.priority)]}>
            <Pressable onPress={() => openTask(item)} style={styles.main}>
              <Txt weight="semibold" style={styles.title}>
                {locale === 'ne' ? item.titleNp || item.titleEn : item.titleEn}
              </Txt>
              <Muted>
                {item.animalHerdNumber ? `${item.animalHerdNumber} · ` : ''}
                {formatDateTime(item.dueAt, locale)}
              </Muted>
            </Pressable>
            {tab === 'active' ? (
              <>
                <View style={styles.actions}>
                  <Button label={t('inbox.do')} variant="secondary" onPress={() => openTask(item)} />
                  {scanRequired(item) ? (
                    <Muted>{t('inbox.scanRequired')}</Muted>
                  ) : (
                    <Button
                      label={t('inbox.done')}
                      variant="secondary"
                      onPress={() => void complete(item)}
                    />
                  )}
                  <Button label="+1h" variant="secondary" onPress={() => void snooze(item, '1h')} />
                  <Button label="+1d" variant="secondary" onPress={() => void snooze(item, '1d')} />
                  <Button label="+1w" variant="secondary" onPress={() => void snooze(item, '1w')} />
                  <Button
                    label={t('inbox.dismiss')}
                    variant="secondary"
                    onPress={() => setDismissId(dismissId === item.id ? null : item.id)}
                  />
                </View>
                {dismissId === item.id ? (
                  <View style={styles.dismiss}>
                    {DISMISS.map((reason) => (
                      <Button
                        key={reason}
                        variant="ghost"
                        label={t(`inbox.reason.${reason}`)}
                        onPress={() => void dismissWith(item, reason)}
                      />
                    ))}
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
        )}
      />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  listFlex: { flex: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 48, flexGrow: 1 },
  tabs: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 4,
    borderRadius: 12,
    backgroundColor: color.surfaceMuted,
    gap: 4,
  },
  tab: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabOn: {
    backgroundColor: color.surface,
  },
  tabText: { color: color.textMuted, fontSize: 14 },
  tabTextOn: { color: color.textPrimary, fontSize: 14 },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: color.border,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {
    backgroundColor: color.brand,
    borderColor: color.brandStrong,
  },
  checkMark: { color: color.surface, fontSize: 13, fontWeight: '700' },
  filterLabel: { fontSize: 14, color: color.textPrimary, flex: 1 },
  mute: { marginHorizontal: 16, marginBottom: 12 },
  card: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.md,
    gap: space.sm,
    overflow: 'hidden',
    borderLeftWidth: 5,
  },
  prioCritical: { borderLeftColor: color.danger },
  prioHigh: { borderLeftColor: color.ember },
  prioNormal: { borderLeftColor: color.brandStrong },
  prioLow: { borderLeftColor: color.textMuted },
  main: { gap: 6 },
  title: { fontSize: 16, color: color.textPrimary },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  dismiss: { gap: 8, marginTop: 4 },
});
