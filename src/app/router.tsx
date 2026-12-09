import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LoadingState } from "@/components/data/States";
import { AdminShell } from "@/components/layout/AdminShell";
import { RequireAuth } from "@/auth/RequireAuth";
import { LoginPage } from "@/features/auth/LoginPage";
import { AccessDeniedPage, AuthCallbackPage, MfaPage, NotFoundPage } from "@/features/auth/AuthPages";
import { OverviewPage } from "@/features/overview/OverviewPage";
import { UsersPage } from "@/features/users/UsersPage";
import { UserDetailPage } from "@/features/users/UserDetailPage";
import { ModerationPage } from "@/features/moderation/ModerationPage";
import { CaseDetailPage } from "@/features/moderation/CaseDetailPage";
import { ContentPage } from "@/features/content/ContentPage";
import { ChannelsPage } from "@/features/channels/ChannelsPage";
import { ToliesPage } from "@/features/tolies/ToliesPage";
import { DictionaryPage } from "@/features/dictionary/DictionaryPage";
import { AnnouncementsPage } from "@/features/announcements/AnnouncementsPage";
import { HealthPage } from "@/features/health/HealthPage";
import { AuditPage } from "@/features/audit/AuditPage";
import { StaffPage } from "@/features/staff/StaffPage";
import { SettingsPage } from "@/features/settings/SettingsPage";

const AnalyticsPage = lazy(async () => {
  const { AnalyticsPage } = await import("@/features/analytics/AnalyticsPage");
  return { default: AnalyticsPage };
});

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/mfa" element={<MfaPage />} />
      <Route path="/mfa/setup" element={<MfaPage />} />
      <Route path="/access-denied" element={<AccessDeniedPage />} />

      <Route
        path="/"
        element={
          <RequireAuth>
            <AdminShell>
              <Navigate to="/overview" replace />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/overview"
        element={
          <RequireAuth permission="overview.read">
            <AdminShell>
              <OverviewPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/users"
        element={
          <RequireAuth permission="users.read">
            <AdminShell>
              <UsersPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/users/:id"
        element={
          <RequireAuth permission="users.read">
            <AdminShell>
              <UserDetailPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/moderation"
        element={
          <RequireAuth permission="reports.read">
            <AdminShell>
              <ModerationPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/moderation/:caseId"
        element={
          <RequireAuth permission="reports.read">
            <AdminShell>
              <CaseDetailPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/audit"
        element={
          <RequireAuth permission="audit.read">
            <AdminShell>
              <AuditPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/content"
        element={
          <RequireAuth permission="reports.read">
            <AdminShell>
              <ContentPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/channels"
        element={
          <RequireAuth permission="channels.read">
            <AdminShell>
              <ChannelsPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/tolis"
        element={
          <RequireAuth permission="toli.system.read">
            <AdminShell>
              <ToliesPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/dictionary"
        element={
          <RequireAuth permission="dictionary.write">
            <AdminShell>
              <DictionaryPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/announcements"
        element={
          <RequireAuth permission="notices.publish">
            <AdminShell>
              <AnnouncementsPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/analytics"
        element={
          <RequireAuth permission="analytics.read">
            <AdminShell>
              <Suspense fallback={<LoadingState label="Loading analytics" />}>
                <AnalyticsPage />
              </Suspense>
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/health"
        element={
          <RequireAuth permission="ops.read">
            <AdminShell>
              <HealthPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/staff"
        element={
          <RequireAuth permission="staff.manage">
            <AdminShell>
              <StaffPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route
        path="/settings"
        element={
          <RequireAuth>
            <AdminShell>
              <SettingsPage />
            </AdminShell>
          </RequireAuth>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
