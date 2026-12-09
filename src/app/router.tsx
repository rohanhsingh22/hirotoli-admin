import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthFrame } from "@/components/layout/AuthFrame";
import { AdminShell } from "@/components/layout/AdminShell";
import { RequireAuth } from "@/auth/RequireAuth";
import { LoginPage } from "@/features/auth/LoginPage";
import { AccessDeniedPage, AuthCallbackPage, MfaPage, NotFoundPage } from "@/features/auth/AuthPages";
import { OverviewPage } from "@/features/overview/OverviewPage";
import { UsersPage } from "@/features/users/UsersPage";
import { ModerationPage } from "@/features/moderation/ModerationPage";
import { ContentPage } from "@/features/content/ContentPage";
import { ChannelsPage } from "@/features/channels/ChannelsPage";
import { ToliesPage } from "@/features/tolies/ToliesPage";
import { DictionaryPage } from "@/features/dictionary/DictionaryPage";
import { AnnouncementsPage } from "@/features/announcements/AnnouncementsPage";
import { HealthPage } from "@/features/health/HealthPage";
import { AuditPage } from "@/features/audit/AuditPage";
import { StaffPage } from "@/features/staff/StaffPage";
import { SettingsPage } from "@/features/settings/SettingsPage";

const UserDetailPage = lazy(() => import("@/features/users/UserDetailPage").then(({ UserDetailPage }) => ({ default: UserDetailPage })));
const CaseDetailPage = lazy(() => import("@/features/moderation/CaseDetailPage").then(({ CaseDetailPage }) => ({ default: CaseDetailPage })));

const AnalyticsPage = lazy(async () => {
  const { AnalyticsPage } = await import("@/features/analytics/AnalyticsPage");
  return { default: AnalyticsPage };
});

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthFrame />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/mfa" element={<MfaPage />} />
        <Route path="/mfa/setup" element={<MfaPage />} />
        <Route path="/access-denied" element={<AccessDeniedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route element={<RequireAuth><AdminShell /></RequireAuth>}>
        <Route index element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<RequireAuth permission="overview.read"><OverviewPage /></RequireAuth>} />
        <Route path="/users" element={<RequireAuth permission="users.read"><UsersPage /></RequireAuth>} />
        <Route path="/users/:id" element={<RequireAuth permission="users.read"><UserDetailPage /></RequireAuth>} />
        <Route path="/moderation" element={<RequireAuth permission="reports.read"><ModerationPage /></RequireAuth>} />
        <Route path="/moderation/:caseId" element={<RequireAuth permission="reports.read"><CaseDetailPage /></RequireAuth>} />
        <Route path="/audit" element={<RequireAuth permission="audit.read"><AuditPage /></RequireAuth>} />
        <Route path="/content" element={<RequireAuth permission="reports.read"><ContentPage /></RequireAuth>} />
        <Route path="/channels" element={<RequireAuth permission="channels.read"><ChannelsPage /></RequireAuth>} />
        <Route path="/tolis" element={<RequireAuth permission="toli.system.read"><ToliesPage /></RequireAuth>} />
        <Route path="/dictionary" element={<RequireAuth permission="dictionary.write"><DictionaryPage /></RequireAuth>} />
        <Route path="/announcements" element={<RequireAuth permission="notices.publish"><AnnouncementsPage /></RequireAuth>} />
        <Route path="/analytics" element={<RequireAuth permission="analytics.read"><AnalyticsPage /></RequireAuth>} />
        <Route path="/health" element={<RequireAuth permission="ops.read"><HealthPage /></RequireAuth>} />
        <Route path="/staff" element={<RequireAuth permission="staff.manage"><StaffPage /></RequireAuth>} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
