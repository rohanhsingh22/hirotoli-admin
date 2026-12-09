import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  useGetUserDetailQuery,
  useGetUserModerationHistoryQuery,
  useSanctionUserMutation,
  useGetAdminMeQuery,
} from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/data/StatusBadge";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AccountSupport } from "./AccountSupport";
import { SanctionDialog } from "@/components/moderation/SanctionDialog";
import type { SanctionKind } from "@/types/admin";

export function UserDetailPage() {
  const { id = "" } = useParams();
  const { can } = useAdminAuth();
  const { data: me } = useGetAdminMeQuery();
  const {
    data: user,
    error: userError,
    isLoading: userLoading,
    refetch: refetchUser,
  } = useGetUserDetailQuery(id, { skip: !id });
  const {
    data: history,
    error: historyError,
    isLoading: historyLoading,
    refetch: refetchHistory,
  } = useGetUserModerationHistoryQuery(id, { skip: !id });
  const [sanction, { isLoading: sanctionPending, error: sanctionError, reset: resetSanction }] =
    useSanctionUserMutation();
  const [dialogKind, setDialogKind] = useState<SanctionKind | null>(null);

  const canMute = can("users.mute");
  const canBan = can("users.ban");
  const isSelf = me && user ? me.id === user.id : false;

  const openDialog = (kind: SanctionKind) => {
    resetSanction();
    setDialogKind(kind);
  };

  const confirmSanction = async (reason: string) => {
    if (!dialogKind) return;
    try {
      await sanction({ id, kind: dialogKind, reason }).unwrap();
      setDialogKind(null);
      refetchUser();
      refetchHistory();
    } catch {
      // Error surfaces via sanctionError below.
    }
  };

  const sanctionErrorMessage = sanctionError
    ? normalizeApiError(sanctionError).message
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Safety"
        title={user ? user.displayName : "User detail"}
        subtitle={
          user
            ? `@${user.username} · ${user.publicUserId} · joined ${new Date(user.createdAt).toLocaleDateString()}`
            : "Permitted account data, audited sanctions, and moderation history."
        }
        actions={
          <Link to="/users">
            <Button size="sm" variant="outline">
              Back to users
            </Button>
          </Link>
        }
      />

      {userLoading ? <LoadingState label="Loading user" /> : null}
      {userError ? (
        <ErrorState
          title="User failed to load"
          detail={normalizeApiError(userError).message}
          onRetry={() => refetchUser()}
        />
      ) : null}

      {user ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold">Profile</h2>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p>
                  <span className="text-ink-muted">Status: </span>
                  <StatusBadge status={user.status} />
                </p>
                <p>
                  <span className="text-ink-muted">Role: </span>
                  {user.role}
                </p>
                <p>
                  <span className="text-ink-muted">Toli: </span>
                  {user.toli ?? "—"}
                </p>
                <p>
                  <span className="text-ink-muted">Public ID: </span>
                  <span className="font-mono text-xs">{user.publicUserId}</span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold">Activity</h2>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p>Thoughts: {user.activity.thoughts}</p>
                <p>Channel messages: {user.activity.channelMessages}</p>
                <p>Direct messages sent: {user.activity.directMessages}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold">Safety</h2>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p>Open reports: {user.safety.openReports}</p>
                <p>Prior sanctions: {user.safety.sanctions}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold">Sanctions (reason required, audited)</h2>
            </CardHeader>
            <CardContent className="space-y-2">
              {isSelf ? (
                <p role="alert" className="text-sm">
                  You cannot sanction your own account (backend enforces CANNOT_MODERATE_SELF).
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canMute || sanctionPending || isSelf === true}
                  onClick={() => openDialog("mute")}
                  title={canMute ? "users.mute" : "Requires users.mute"}
                >
                  Mute
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canMute || sanctionPending || isSelf === true}
                  onClick={() => openDialog("unmute")}
                  title={canMute ? "users.mute" : "Requires users.mute"}
                >
                  Unmute
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={!canBan || sanctionPending || isSelf === true}
                  onClick={() => openDialog("ban")}
                  title={canBan ? "users.ban (revokes sessions)" : "Requires users.ban (owner/admin)"}
                >
                  Ban
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!canBan || sanctionPending || isSelf === true}
                  onClick={() => openDialog("unban")}
                  title={canBan ? "users.ban" : "Requires users.ban (owner/admin)"}
                >
                  Unban
                </Button>
              </div>
              {!canMute && !canBan ? (
                <p className="text-xs text-ink-muted">
                  Your role has read-only access to this account.
                </p>
              ) : null}
              {!canBan && canMute ? (
                <p className="text-xs text-ink-muted">
                  Moderators can mute within policy; bans require owner/admin.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </>
      ) : null}

      {historyLoading ? <LoadingState label="Loading moderation history" /> : null}
      {historyError ? (
        <ErrorState
          title="Moderation history failed to load"
          detail={normalizeApiError(historyError).message}
          onRetry={() => refetchHistory()}
        />
      ) : null}
      {history ? (
        <div className="space-y-4">
          <div>
            <h2 className="mb-2 text-base font-semibold">Sanction history</h2>
            <DataTable
              rows={history.moderationActions}
              emptyHint="No prior moderation actions."
              columns={[
                { key: "action", header: "Action", render: (r) => <span className="font-mono text-xs">{r.action}</span> },
                { key: "reason", header: "Reason", render: (r) => r.reason ?? "—" },
                {
                  key: "createdAt",
                  header: "At",
                  render: (r) => new Date(r.createdAt).toLocaleString(),
                },
              ]}
            />
          </div>
          <div>
            <h2 className="mb-2 text-base font-semibold">Audit trail (this user as target)</h2>
            <DataTable
              rows={history.auditEvents}
              emptyHint="No audit events for this user."
              columns={[
                { key: "action", header: "Action", render: (r) => <span className="font-mono text-xs">{r.action}</span> },
                { key: "actor", header: "Actor", render: (r) => r.actorRole },
                { key: "reason", header: "Reason", render: (r) => r.reason ?? "—" },
                {
                  key: "createdAt",
                  header: "At",
                  render: (r) => new Date(r.createdAt).toLocaleString(),
                },
              ]}
            />
          </div>
          <div>
            <h2 className="mb-2 text-base font-semibold">Reports against this user</h2>
            <DataTable
              rows={history.reports.map((r) => ({ ...r, targetType: "report" as const, targetId: r.id, actorId: "", actorRole: "" }))}
              emptyHint="No reports against this user."
              columns={[
                { key: "reason", header: "Reason", render: (r) => r.reason ?? "—" },
                { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                {
                  key: "createdAt",
                  header: "Reported",
                  render: (r) => new Date(r.createdAt).toLocaleString(),
                },
              ]}
            />
          </div>
        </div>
      ) : null}

      {dialogKind && user ? (
        <SanctionDialog
          kind={dialogKind}
          targetDisplayName={user.displayName}
          targetId={user.id}
          pending={sanctionPending}
          serverError={sanctionErrorMessage}
          onConfirm={confirmSanction}
          onCancel={() => setDialogKind(null)}
        />
      ) : null}
      {user ? <AccountSupport key={user.id} user={user} /> : null}
    </div>
  );
}
