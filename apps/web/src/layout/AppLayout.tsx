import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { pendingChangeCount } from '../api/change-requests';
import { breedingBoard, breedingWatch } from '../api/breeding';
import { getDashboardSummary } from '../api/dashboard';
import { listTasks } from '../api/tasks';
import { useTranslation } from 'react-i18next';
import { modulesForRole, type ModuleKey } from '@farm/contracts';
import { useAuth } from '../auth/auth-context';
import { ModuleIcon } from '../components/ModuleIcon';
import {
  ScanAnywhere,
  ScanOverlayProvider,
  TopbarScanButton,
} from '../components/ScanAnywhere';
import { useFarmMode } from '../hooks/useFarmMode';
import { setLocale } from '../i18n';
import { ReminderRuntime } from '../components/ReminderRuntime';
import { readBreedingBoardCache, readBreedingWatchCache } from '../lib/breeding-offline';
import {
  HOUSEHOLD_HIDDEN,
  NON_NAV_MODULES,
  livestockModuleOrder,
} from '../lib/navigation';

function NavSup({ count }: { count: number }) {
  if (count <= 0) return null;
  return <sup className="nav-count-sup">{count}</sup>;
}

/**
 * Sidebar groups. The livestock entries are spliced in from the farm's
 * tracking mode so the primary surface leads.
 */
function navGroups(livestock: ModuleKey[]): { labelKey: string; modules: ModuleKey[] }[] {
  return [
    {
      labelKey: 'nav.group.home',
      modules: ['dashboard', 'shed', 'inbox'],
    },
    {
      labelKey: 'nav.group.farm',
      modules: [
        ...livestock,
        'groups',
        'fish',
        'scan',
        'health',
        'breeding',
        'production',
        'feed',
        'inventory',
      ],
    },
    {
      labelKey: 'nav.group.money',
      modules: ['expenses', 'revenue', 'pnl'],
    },
    {
      labelKey: 'nav.group.insights',
      modules: ['reports'],
    },
  ];
}

function MoreGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        d="M5 7h14M5 12h14M5 17h10"
      />
    </svg>
  );
}

function FarmMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect width="28" height="28" rx="8" fill="rgba(255,255,255,0.18)" />
        <path
          d="M8 18.5c2.2-4.2 4.6-6.5 6-6.5s3.8 2.3 6 6.5"
          stroke="#fff"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="14" cy="10" r="2.2" fill="#fff" />
      </svg>
    </span>
  );
}

/** Role-aware shell: moss sidebar + cream top bar + mobile tabs. */
export function AppLayout() {
  return (
    <ScanOverlayProvider>
      <AppLayoutInner />
    </ScanOverlayProvider>
  );
}

function AppLayoutInner() {
  const { user, signOut, can } = useAuth();
  const { household, livestockTrackingMode } = useFarmMode();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  const farmRole = user?.role ?? null;
  const roleModules = farmRole ? modulesForRole(farmRole) : [];
  const canBreeding = roleModules.includes('breeding');
  const canInbox = roleModules.includes('inbox');
  const canHealth = roleModules.includes('health');
  const canInventory = roleModules.includes('inventory');
  const canRevenue = roleModules.includes('revenue') && can('finance:read');
  const approver = can('changes:approve');

  const pendingQuery = useQuery({
    queryKey: ['change-requests-count'],
    queryFn: pendingChangeCount,
    enabled: Boolean(user) && approver,
    refetchInterval: 60_000,
  });
  const pendingChanges = approver ? (pendingQuery.data?.count ?? 0) : 0;

  const watchNavQ = useQuery({
    queryKey: ['breeding', 'watch'],
    queryFn: () => breedingWatch(),
    enabled: canBreeding,
    refetchInterval: 60_000,
    placeholderData: readBreedingWatchCache() ?? undefined,
  });
  const boardNavQ = useQuery({
    queryKey: ['breeding', 'board'],
    queryFn: () => breedingBoard(),
    enabled: canBreeding,
    refetchInterval: 60_000,
    placeholderData: readBreedingBoardCache() ?? undefined,
  });
  const inboxQ = useQuery({
    queryKey: ['tasks'],
    queryFn: listTasks,
    enabled: canInbox,
    refetchInterval: 60_000,
  });
  const dashQ = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: getDashboardSummary,
    enabled: Boolean(user) && (canHealth || canInventory || canRevenue),
    refetchInterval: 60_000,
  });

  const breedingNavTotal =
    (watchNavQ.data?.totalAnimals ?? 0) + (boardNavQ.data?.summary.totalActions ?? 0);
  const inboxNavTotal = useMemo(() => {
    const page = inboxQ.data;
    if (!page) return 0;
    if (typeof page.total === 'number' && Number.isFinite(page.total)) return page.total;
    return page.items.filter(
      (task) => task.status === 'PENDING' || task.status === 'SNOOZED',
    ).length;
  }, [inboxQ.data]);
  const alerts = dashQ.data?.alerts;
  const healthNavTotal =
    (alerts?.healthOverdue.length ?? 0) + (alerts?.vaccineToday?.length ?? 0);
  const inventoryNavTotal =
    (alerts?.inventoryCritical.length ?? 0) + (alerts?.inventoryExpiring?.length ?? 0);
  const revenueNavTotal = alerts?.unpaidRevenue?.length ?? 0;

  const navCounts = useMemo(() => {
    const counts: Partial<Record<ModuleKey, number>> = {};
    if (inboxNavTotal > 0) counts.inbox = inboxNavTotal;
    if (breedingNavTotal > 0) counts.breeding = breedingNavTotal;
    if (healthNavTotal > 0) counts.health = healthNavTotal;
    if (inventoryNavTotal > 0) counts.inventory = inventoryNavTotal;
    if (canRevenue && revenueNavTotal > 0) counts.revenue = revenueNavTotal;
    return counts;
  }, [
    inboxNavTotal,
    breedingNavTotal,
    healthNavTotal,
    inventoryNavTotal,
    canRevenue,
    revenueNavTotal,
  ]);

  if (!user || !farmRole) return null;
  const allowed = new Set(modulesForRole(farmRole));
  const groups = navGroups(livestockModuleOrder(livestockTrackingMode));

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const today = new Intl.DateTimeFormat(i18n.language === 'ne' ? 'ne-NP' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date());

  return (
    <div className={`app-shell${moreOpen ? ' more-open' : ''}`}>
      <button
        type="button"
        className="sidebar-backdrop"
        aria-label={t('common.close')}
        onClick={() => setMoreOpen(false)}
      />
      <nav className="sidebar" aria-label={t('appName')}>
        <div className="sidebar-brand">
          <FarmMark />
          <div>
            {t('appName')}
            <span>
              {user.farmName}
              {household ? ` · ${t('admin.modeHousehold')}` : ''}
            </span>
          </div>
        </div>

        {groups.map((group) => {
          const items = group.modules.filter(
            (m) =>
              allowed.has(m) &&
              !NON_NAV_MODULES.has(m) &&
              !(household && HOUSEHOLD_HIDDEN.has(m)),
          );
          if (items.length === 0) return null;
          return (
            <div key={group.labelKey} className="nav-group">
              <div className="nav-group-label">{t(group.labelKey)}</div>
              {items.map((m) => (
                <NavLink
                  key={m}
                  to={`/${m}`}
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  <ModuleIcon module={m} />
                  {t(`nav.${m}`)}
                  <NavSup count={navCounts[m] ?? 0} />
                </NavLink>
              ))}
              {group.labelKey === 'nav.group.home' && allowed.has('shed') && (
                <>
                  <NavLink to="/shed/cohort">{t('nav.cohort')}</NavLink>
                  <NavLink to="/shed/sheet">{t('nav.dailySheet')}</NavLink>
                </>
              )}
              {group.labelKey === 'nav.group.home' && allowed.has('inbox') && (
                <NavLink to="/approvals">
                  {t('nav.approvals')}
                  <NavSup count={pendingChanges} />
                </NavLink>
              )}
              {group.labelKey === 'nav.group.money' &&
                allowed.has('pnl') &&
                can('finance:read') &&
                !household && (
                <NavLink to="/profit">{t('nav.profit')}</NavLink>
              )}
            </div>
          );
        })}

        {(can('users:manage') || can('audit:read')) && (
          <div className="nav-group">
            <div className="nav-group-label">{t('nav.group.admin')}</div>
            {can('users:manage') && (
              <NavLink to="/admin/members">{t('nav.members')}</NavLink>
            )}
            {can('audit:read') && (
              <NavLink to="/admin/audit">{t('nav.audit')}</NavLink>
            )}
          </div>
        )}
      </nav>
      <div className="main">
        <header className="topbar">
          <div className="topbar-meta">
            <strong>{user.farmName}</strong>
            <span>{today}</span>
          </div>
          <div className="topbar-actions">
            <TopbarScanButton />
            <div className="topbar-user">
              <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
              <span>
                <strong>{user.name}</strong>
                {t(`common.role.${user.role}`)}
              </span>
            </div>
            <button
              className="btn ghost"
              type="button"
              onClick={() => setLocale(i18n.language === 'en' ? 'ne' : 'en')}
              aria-label="Switch language"
            >
              {i18n.language === 'en' ? 'नेपाली' : 'English'}
            </button>
            <button className="btn ghost" type="button" onClick={() => void handleSignOut()}>
              {t('nav.logout')}
            </button>
          </div>
        </header>
        <main className="content fade-in">
          <Outlet />
        </main>
      </div>
      <ScanAnywhere />
      <ReminderRuntime />
      {/* Mobile: Home / Shed / Inbox / More + ember Scan FAB (from ScanAnywhere) */}
      <nav className="tab-bar no-print" aria-label={t('appName')}>
        {allowed.has('dashboard') && (
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'active' : '')}>
            <ModuleIcon module="dashboard" size={20} />
            {t('nav.dashboard')}
          </NavLink>
        )}
        {allowed.has('shed') && (
          <NavLink to="/shed" className={({ isActive }) => (isActive ? 'active' : '')}>
            <ModuleIcon module="shed" size={20} />
            {t('nav.shed')}
          </NavLink>
        )}
        {allowed.has('inbox') && (
          <NavLink to="/inbox" className={({ isActive }) => (isActive ? 'active' : '')}>
            <ModuleIcon module="inbox" size={20} />
            <span className="tab-bar-label">
              {t('nav.inbox')}
              <NavSup count={navCounts.inbox ?? 0} />
            </span>
          </NavLink>
        )}
        <button
          type="button"
          className={moreOpen ? 'active' : ''}
          onClick={() => setMoreOpen((v) => !v)}
        >
          <MoreGlyph />
          {t('nav.more')}
        </button>
      </nav>
    </div>
  );
}
