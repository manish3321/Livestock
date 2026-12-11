import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { PageResult, TaskDto } from '@farm/contracts';
import { enqueueTaskComplete } from '../core/scan-round';
import { destFromActionPath } from '../lib/action-path';
import { useLocale } from '../locale/LocaleProvider';
import type { RootStackParamList } from '../navigation/types';
import { useFarm } from '../state/FarmProvider';
import { color, radius } from '../theme/tokens';
import { AnimalPhoto } from './AnimalPhoto';
import { ModuleIcon } from './ModuleIcon';
import { Txt } from './ui';

type Bucket = 'overdue' | 'today' | 'tomorrow';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Late work stays short so today's and tomorrow's lists are still on screen. */
const SHOW: Record<Bucket, number> = { overdue: 3, today: 6, tomorrow: 4 };
const SCAN_ONLY = new Set(['APPLY_MARKER', 'REMOVE_MARKER']);
const REFRESH_MS = 30_000;

function startOfLocalDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function effectiveDue(task: TaskDto): number {
  const at = task.status === 'SNOOZED' && task.snoozedUntil ? task.snoozedUntil : task.dueAt;
  return new Date(at).getTime();
}

function clock(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function shortDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS_EN[d.getMonth()]}`;
}

/** The worker's day at a glance: late, today, tomorrow — so nothing has to be remembered. */
export function TodayTasks() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { api, store, persist, syncNow, user, revision } = useFarm();
  const { t, locale } = useLocale();
  const [tasks, setTasks] = useState<TaskDto[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Bucket | null>(null);
  const focused = useIsFocused();
  const inFlight = useRef(false);
  const lastLoadAt = useRef(0);

  const load = useCallback(async (force: boolean) => {
    if (inFlight.current) return;
    if (!force && Date.now() - lastLoadAt.current < REFRESH_MS) return;
    inFlight.current = true;
    lastLoadAt.current = Date.now();
    // Show what we already have so coming back after a task is not a blank wait.
    const cached = [...store.tasks.values()] as unknown as TaskDto[];
    const open = cached.filter((task) => task.status === 'PENDING' || task.status === 'SNOOZED');
    setTasks((prev) => {
      if (prev && prev.length > 0) return prev;
      return open;
    });
    if (open.length === 0) setLoading(true);
    const endOfTomorrow = new Date(startOfLocalDay(new Date()) + 2 * DAY_MS - 1).toISOString();
    try {
      const page = await api.get<PageResult<TaskDto>>(
        `/v1/tasks?page=1&pageSize=200&dueBefore=${encodeURIComponent(endOfTomorrow)}`,
      );
      setTasks(page.items);
    } catch {
      setTasks(open);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [api, store.tasks]);

  useFocusEffect(
    useCallback(() => {
      void load(true);
    }, [load]),
  );

  // Background sync bumps the revision often; refresh quietly and not more than every REFRESH_MS.
  useEffect(() => {
    if (focused) void load(false);
  }, [focused, load, revision]);

  const buckets = useMemo(() => {
    const today = startOfLocalDay(new Date());
    const out: Record<Bucket, TaskDto[]> = { overdue: [], today: [], tomorrow: [] };
    for (const task of tasks ?? []) {
      if (task.status !== 'PENDING' && task.status !== 'SNOOZED') continue;
      const due = effectiveDue(task);
      if (due < today) out.overdue.push(task);
      else if (due < today + DAY_MS) out.today.push(task);
      else if (due < today + 2 * DAY_MS) out.tomorrow.push(task);
    }
    const mineFirst = (a: TaskDto, b: TaskDto) =>
      Number(b.assignedToId === user?.id) - Number(a.assignedToId === user?.id) ||
      effectiveDue(a) - effectiveDue(b);
    out.overdue.sort(mineFirst);
    out.today.sort(mineFirst);
    out.tomorrow.sort(mineFirst);
    return out;
  }, [tasks, user?.id]);

  const open = (task: TaskDto) => {
    const dest =
      destFromActionPath(task.actionPath) ??
      (task.animalId ? { name: 'AnimalDetail' as const, params: { id: task.animalId } } : null);
    if (!dest) return;
    (navigation as { navigate: (name: string, params?: object) => void }).navigate(dest.name, dest.params);
  };

  const complete = async (task: TaskDto) => {
    setBusyId(task.id);
    try {
      await api.completeTask(task.id, { byScan: false });
    } catch {
      enqueueTaskComplete(store, task.id, { byScan: false });
      persist();
      void syncNow();
    } finally {
      setTasks((list) => (list ?? []).filter((row) => row.id !== task.id));
      setBusyId(null);
    }
  };

  const leftToday = buckets.overdue.length + buckets.today.length;

  const renderRow = (task: TaskDto, bucket: Bucket) => {
    const mine = Boolean(user?.id && task.assignedToId === user.id);
    const kind = t(`today.kind.${task.type}`, { defaultValue: t('today.other') });
    const detail = locale === 'ne' ? task.titleNp || task.titleEn : task.titleEn;
    const animal = task.animalId ? task.animalHerdNumber || task.animalName : null;
    const late = bucket === 'overdue';
    const canDone = bucket !== 'tomorrow' && !SCAN_ONLY.has(task.type);
    const busy = busyId === task.id;

    return (
      <Pressable
        key={task.id}
        style={({ pressed }) => [
          styles.row,
          late ? styles.rowLate : styles.rowPlain,
          pressed && styles.rowPressed,
        ]}
        onPress={() => open(task)}
        accessibilityRole="button"
        accessibilityLabel={`${animal || kind}, ${t('today.open')}`}
      >
        {task.animalId ? (
          <AnimalPhoto
            animalId={task.animalId}
            photoUrl={task.animalPhotoUrl}
            species={task.animalSpecies}
            size={52}
          />
        ) : (
          <View style={styles.iconBox}>
            <ModuleIcon module="inbox" size={24} color={color.brand} />
          </View>
        )}
        <View style={styles.rowBody}>
          <View style={styles.rowTop}>
            <Txt weight="bold" style={styles.rowNumber} numberOfLines={1}>
              {animal || kind}
            </Txt>
            <Txt weight="semibold" style={[styles.rowTime, late && styles.rowTimeLate]}>
              {bucket === 'tomorrow' ? clock(effectiveDue(task)) : shortDate(effectiveDue(task))}
            </Txt>
          </View>
          <Txt style={[styles.rowKind, late && styles.rowKindLate]} numberOfLines={2}>
            {animal ? kind : detail}
          </Txt>
          {mine ? (
            <View style={styles.mine}>
              <Txt weight="bold" style={styles.mineText}>
                {t('today.mine')}
              </Txt>
            </View>
          ) : null}
        </View>
        {canDone ? (
          <Pressable
            onPress={() => void complete(task)}
            disabled={busy}
            hitSlop={8}
            style={({ pressed }) => [
              styles.doneBtn,
              busy && styles.doneBtnBusy,
              pressed && !busy && styles.doneBtnPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('today.done')}
          >
            {busy ? (
              <ActivityIndicator size="small" color="#FFFDF9" />
            ) : (
              <Txt weight="bold" style={styles.doneBtnText}>
                ✓
              </Txt>
            )}
          </Pressable>
        ) : (
          <View style={styles.chevronWrap}>
            <Txt style={styles.chevron}>›</Txt>
          </View>
        )}
      </Pressable>
    );
  };

  const section = (bucket: Bucket, label: string, empty?: string) => {
    const rows = buckets[bucket];
    if (rows.length === 0 && !empty) return null;
    return (
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Txt
            weight="bold"
            style={[styles.sectionLabel, bucket === 'overdue' && { color: color.danger }]}
          >
            {label}
          </Txt>
          {rows.length > 0 ? (
            <View style={[styles.count, bucket === 'overdue' && styles.countLate]}>
              <Txt weight="bold" style={[styles.countText, bucket === 'overdue' && { color: color.danger }]}>
                {rows.length}
              </Txt>
            </View>
          ) : null}
        </View>
        {rows.length === 0 ? <Txt muted style={styles.empty}>{empty}</Txt> : null}
        <View style={styles.list}>
          {rows.slice(0, expanded === bucket ? 50 : SHOW[bucket]).map((task) => renderRow(task, bucket))}
        </View>
        {rows.length > SHOW[bucket] ? (
          <Pressable
            onPress={() => setExpanded((v) => (v === bucket ? null : bucket))}
            style={styles.more}
            accessibilityRole="button"
          >
            <Txt weight="bold" style={{ color: bucket === 'overdue' ? color.danger : color.brand }}>
              {expanded === bucket ? t('today.showLess') : t('today.showMore', { n: rows.length - SHOW[bucket] })}
            </Txt>
          </Pressable>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Txt weight="display" style={styles.title}>
            {t('today.title')}
          </Txt>
          <Txt muted style={styles.subtitle}>
            {t('today.subtitle')}
          </Txt>
        </View>
        {loading && !tasks ? (
          <ActivityIndicator color={color.brand} />
        ) : tasks ? (
          <View style={[styles.count, leftToday > 0 ? styles.countLate : styles.countOk]}>
            <Txt
              weight="bold"
              style={[styles.countText, { color: leftToday > 0 ? color.danger : color.success }]}
            >
              {t('today.countLeft', { n: leftToday })}
            </Txt>
          </View>
        ) : null}
      </View>

      {tasks ? (
        <View style={styles.sections}>
          {section('overdue', t('today.overdue'))}
          {section('today', t('today.today'), buckets.overdue.length === 0 ? t('today.nothingToday') : undefined)}
          {section('tomorrow', t('today.tomorrow'), t('today.nothingTomorrow'))}
          <Pressable
            onPress={() => navigation.navigate('Inbox')}
            style={styles.seeAll}
            accessibilityRole="button"
          >
            <Txt weight="semibold" style={styles.seeAllText}>
              {t('today.seeAll')} →
            </Txt>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.lg ?? 12,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 18, color: color.brandStrong },
  subtitle: { fontSize: 12, marginTop: 2 },
  sections: { gap: 12 },
  section: { gap: 6 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionLabel: {
    fontSize: 12,
    color: color.brandStrong,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  count: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: color.mint,
  },
  countLate: { backgroundColor: color.dangerSubtle },
  countOk: { backgroundColor: color.successSubtle },
  countText: { fontSize: 12, color: color.brand },
  empty: { fontSize: 13, paddingVertical: 4 },
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: radius.md ?? 10,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 8,
    minHeight: 64,
  },
  rowPlain: { backgroundColor: '#FFFFFF' },
  rowLate: { backgroundColor: color.dangerSubtle, borderColor: '#F5C6C6' },
  rowPressed: { opacity: 0.88 },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: color.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1, gap: 2, minWidth: 0 },
  rowTop: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  rowNumber: { flex: 1, fontSize: 16, color: color.textPrimary },
  rowTime: { fontSize: 12, color: color.textSecondary },
  rowTimeLate: { color: color.danger },
  rowKind: { fontSize: 13, color: color.textSecondary },
  rowKindLate: { color: color.danger },
  mine: {
    alignSelf: 'flex-start',
    marginTop: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: color.brand,
  },
  mineText: { color: '#FFFDF9', fontSize: 10 },
  doneBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: color.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnPressed: { backgroundColor: color.brandStrong },
  doneBtnBusy: { opacity: 0.55 },
  doneBtnText: { fontSize: 18, color: '#FFFDF9', lineHeight: 20 },
  chevronWrap: {
    width: 28,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: { fontSize: 22, color: color.textMuted, lineHeight: 24 },
  more: { alignSelf: 'flex-start', paddingVertical: 4 },
  seeAll: { alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 2 },
  seeAllText: { fontSize: 14, color: color.brand },
});
