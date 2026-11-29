import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider } from './auth/auth-context';
import {
  RequireAuth,
  RequireCommercial,
  RequireFarm,
  RequireModule,
  RequirePlatform,
} from './auth/ProtectedRoute';
import { AppLayout } from './layout/AppLayout';
import { ForbiddenPage, NotFoundPage } from './pages/ErrorPages';
import { LoginPage } from './pages/LoginPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsOfServicePage } from './pages/TermsOfServicePage';
import {
  PlatformClientDetailPage,
  PlatformClientsPage,
  PlatformLayout,
} from './pages/platform/PlatformPages';
import {
  BatchDetailPage,
  FishBatchesPage,
  LivestockBatchesPage,
  PoultryBatchesPage,
} from './pages/batches/BatchesPages';
import { AnimalDetailPage, AnimalFormPage } from './pages/animals/AnimalDetailPage';
import { AnimalsListPage } from './pages/animals/AnimalsListPage';
import { AnimalsImportPage } from './pages/animals/AnimalsImportPage';
import { TagPrintPage } from './pages/animals/TagPrintPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ExpensesPage } from './pages/expenses/ExpensesPage';
import { RevenuePage } from './pages/revenue/RevenuePage';
import { PnlPage } from './pages/pnl/PnlPage';
import { InventoryPage } from './pages/inventory/InventoryPage';
import { HealthPage } from './pages/health/HealthPage';
import { BreedingPage } from './pages/breeding/BreedingPage';
import { ProductionPage } from './pages/production/ProductionPage';
import { FeedPage } from './pages/feed/FeedPage';
import { AdminAuditPage, AdminMembersPage } from './pages/admin/AdminPages';
import { ReportsPage } from './pages/reports/ReportsPage';
import { AnimalScanPage, BatchScanPage } from './pages/scan/ScanPages';
import { ScanHubPage } from './pages/scan/ScanHubPage';
import { ShedPage } from './pages/shed/ShedPage';
import { CohortPage } from './pages/shed/CohortPage';
import { DailySheetPage } from './pages/shed/DailySheetPage';
import { InboxPage } from './pages/inbox/InboxPage';
import { ApprovalsPage } from './pages/approvals/ApprovalsPage';
import { ProfitPage } from './pages/money/ProfitPage';

/**
 * Individuals moved from /animals/stock to /animals when the batch-first
 * routing was flipped. Bookmarks and any printed sheet with the old path keep
 * working through these redirects.
 */
function LegacyStockRedirect({ suffix = '' }: { suffix?: string }) {
  const { id } = useParams();
  return <Navigate to={id ? `/animals/${id}${suffix}` : '/animals'} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsOfServicePage />} />
        <Route element={<RequireAuth />}>
          <Route element={<RequirePlatform />}>
            <Route path="/platform" element={<PlatformLayout />}>
              <Route index element={<PlatformClientsPage />} />
              <Route path="clients/:farmId" element={<PlatformClientDetailPage />} />
            </Route>
          </Route>

          <Route element={<RequireFarm />}>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />

            <Route element={<RequireModule module="dashboard" />}>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Route>

            <Route element={<RequireModule module="animals" />}>
              <Route path="/animals" element={<AnimalsListPage />} />
              <Route path="/animals/import" element={<AnimalsImportPage />} />
              <Route path="/animals/tags" element={<TagPrintPage />} />
              <Route path="/animals/new" element={<AnimalFormPage mode="create" />} />
              <Route path="/animals/:id" element={<AnimalDetailPage />} />
              <Route path="/animals/:id/edit" element={<AnimalFormPage mode="edit" />} />

              <Route path="/animals/stock" element={<Navigate to="/animals" replace />} />
              <Route
                path="/animals/stock/new"
                element={<Navigate to="/animals/new" replace />}
              />
              <Route path="/animals/stock/:id" element={<LegacyStockRedirect />} />
              <Route
                path="/animals/stock/:id/edit"
                element={<LegacyStockRedirect suffix="/edit" />}
              />
            </Route>

            <Route element={<RequireModule module="batches" />}>
              <Route path="/batches" element={<LivestockBatchesPage />} />
              <Route path="/batches/:id" element={<BatchDetailPage />} />
            </Route>

            <Route element={<RequireModule module="shed" />}>
              <Route path="/shed" element={<ShedPage />} />
              <Route path="/shed/cohort" element={<CohortPage />} />
              <Route path="/shed/sheet" element={<DailySheetPage />} />
            </Route>

            <Route element={<RequireModule module="inbox" />}>
              <Route path="/inbox" element={<InboxPage />} />
              <Route path="/approvals" element={<ApprovalsPage />} />
            </Route>

            <Route element={<RequireModule module="scan" />}>
              <Route path="/scan" element={<ScanHubPage />} />
              <Route path="/scan/a/:id" element={<AnimalScanPage />} />
              <Route path="/scan/b/:id" element={<BatchScanPage />} />
            </Route>

            <Route element={<RequireModule module="groups" />}>
              <Route path="/groups" element={<PoultryBatchesPage />} />
            </Route>

            <Route element={<RequireModule module="fish" />}>
              <Route path="/fish" element={<FishBatchesPage />} />
            </Route>

            <Route element={<RequireModule module="expenses" />}>
              <Route path="/expenses" element={<ExpensesPage />} />
            </Route>

            <Route element={<RequireModule module="revenue" />}>
              <Route path="/revenue" element={<RevenuePage />} />
            </Route>

            <Route element={<RequireModule module="pnl" />}>
              <Route element={<RequireCommercial />}>
                <Route path="/pnl" element={<PnlPage />} />
                <Route path="/profit" element={<ProfitPage />} />
              </Route>
            </Route>

            <Route element={<RequireModule module="inventory" />}>
              <Route path="/inventory" element={<InventoryPage />} />
            </Route>

            <Route element={<RequireModule module="health" />}>
              <Route path="/health" element={<HealthPage />} />
            </Route>

            <Route element={<RequireModule module="breeding" />}>
              <Route path="/breeding" element={<BreedingPage />} />
            </Route>

            <Route element={<RequireModule module="production" />}>
              <Route path="/production" element={<ProductionPage />} />
            </Route>

            <Route element={<RequireModule module="feed" />}>
              <Route path="/feed" element={<FeedPage />} />
            </Route>

            <Route element={<RequireModule module="reports" />}>
              <Route element={<RequireCommercial />}>
                <Route path="/reports" element={<ReportsPage />} />
              </Route>
            </Route>

            <Route element={<RequireModule module="admin" />}>
              <Route path="/admin/members" element={<AdminMembersPage />} />
              <Route path="/admin/audit" element={<AdminAuditPage />} />
            </Route>

            <Route path="/forbidden" element={<ForbiddenPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
