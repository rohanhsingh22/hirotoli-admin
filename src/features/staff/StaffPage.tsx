import { useEffect, useState } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { ErrorState, EmptyState, LoadingState } from "@/components/data/States";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { config } from "@/lib/config";
import { ActionDialog } from "@/components/data/ActionDialog";
import {
  changeStaffRole,
  createInvitation,
  listInvitations,
  listStaff,
  resetStaffMfa,
  revokeStaffInvitation,
  revokeStaffSessions,
} from "@/api/adminAuth";
import type { StaffInvitation, StaffMember } from "@/types/admin";

export function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [invitations, setInvitations] = useState<StaffInvitation[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteUserId, setInviteUserId] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "moderator" | "owner">("moderator");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [acting, setActing] = useState(false);
  const [roleTarget, setRoleTarget] = useState<StaffMember | null>(null);
  const [nextRole, setNextRole] = useState<Parameters<typeof changeStaffRole>[1] | "">("");
  const [confirmation, setConfirmation] = useState<{ label: string; execute: () => Promise<void> } | null>(null);

  const load = async () => {
    if (config.useMockApi) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [members, invites] = await Promise.all([listStaff(), listInvitations()]);
      setStaff(members);
      setInvitations(invites);
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setActing(true);
    setError(null);
    setInviteToken(null);
    try {
      const result = await createInvitation(inviteUserId.trim(), inviteRole);
      setInviteToken(result.token);
      setInviteUserId("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    } finally {
      setActing(false);
    }
  };

  const handleRoleChange = async () => {
    if (!roleTarget || !nextRole || nextRole === roleTarget.role || acting) return;
    setError(null);
    setActing(true);
    try {
      await changeStaffRole(roleTarget.id, nextRole);
      setRoleTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    } finally {
      setActing(false);
    }
  };

  const handleConfirmation = async () => {
    if (!confirmation) return;
    setActing(true);
    setError(null);
    try {
      await confirmation.execute();
      setConfirmation(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Staff & permissions"
        subtitle="Owner-only invites, role assignment and session revocation. No self-promotion; last owner cannot be removed."
      />
      {config.useMockApi ? (
        <EmptyState
          title="Staff management needs the backend"
          hint="Set VITE_USE_MOCK_API=false and sign in as owner to manage invites and roles. Preview mode never touches staff records."
        />
      ) : null}
      {roleTarget ? (
        <ActionDialog
          title={`Change role for ${roleTarget.displayName}`}
          description={`Current role: ${roleTarget.role}. Changing it revokes their active admin sessions.`}
          confirmLabel="Change role"
          pending={acting}
          disabled={!nextRole || nextRole === roleTarget.role}
          error={error}
          onCancel={() => { setError(null); setRoleTarget(null); }}
          onConfirm={handleRoleChange}
        >
          <label className="block space-y-1 text-sm">
            <span>New role</span>
            <select className="block w-full rounded-xl border border-input bg-surface p-2" value={nextRole} disabled={acting} onChange={(event) => setNextRole(event.target.value as typeof nextRole)}>
              <option value="">Choose a role</option>
              <option value="moderator">Moderator</option>
              <option value="admin">Admin</option>
              <option value="owner">Owner</option>
              <option value="user">User (remove staff access)</option>
            </select>
          </label>
        </ActionDialog>
      ) : null}
      {confirmation ? (
        <ActionDialog
          title="Confirm staff action"
          description={confirmation.label}
          confirmLabel="Confirm"
          pending={acting}
          error={error}
          onCancel={() => { setError(null); setConfirmation(null); }}
          onConfirm={handleConfirmation}
        />
      ) : null}
      {loading ? <LoadingState label="Loading staff" /> : null}
      {error && !roleTarget && !confirmation ? <ErrorState title="Staff action failed" detail={error} onRetry={load} /> : null}
      {!config.useMockApi && staff ? (
        <>
          <DataTable
            rows={staff}
            emptyHint="No staff members yet. Bootstrap the first owner via the backend CLI."
            columns={[
              {
                key: "displayName",
                header: "Staff",
                render: (r) => (
                  <div>
                    <p className="font-medium">{r.displayName}</p>
                    <p className="text-xs text-ink-muted">
                      @{r.username ?? "—"} · {r.role} · {r.status}
                    </p>
                  </div>
                ),
              },
              {
                key: "mfaEnrolled",
                header: "MFA",
                render: (r) => (r.mfaEnrolled ? "enrolled" : "pending"),
              },
              {
                key: "activeSessions",
                header: "Sessions",
                render: (r) => String(r.activeSessions),
              },
              {
                key: "id",
                header: "Actions",
                render: (r) => (
                  <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={acting}
                    onClick={() => {
                      setError(null);
                      setRoleTarget(r);
                      setNextRole("");
                    }}
                  >
                    Change role
                  </Button>
                  {r.activeSessions > 0 ? (
                    <Button size="sm" variant="outline" disabled={acting} onClick={() => {
                      setError(null);
                      setConfirmation({
                        label: `Revoke every active admin session for ${r.displayName}? They will need to sign in again.`,
                        execute: () => revokeStaffSessions(r.id),
                      });
                    }}>Revoke sessions</Button>
                  ) : null}
                  {r.mfaEnrolled ? (
                    <Button size="sm" variant="outline" disabled={acting} onClick={() => setConfirmation({
                      label: `Reset MFA for ${r.displayName}? This revokes their admin sessions and requires enrollment on their next sign-in.`,
                      execute: () => resetStaffMfa(r.id),
                    })}>Reset MFA</Button>
                  ) : null}
                  </div>
                ),
              },
            ]}
          />
          <Card>
            <CardContent className="space-y-3">
              <h2 className="font-semibold">Invite staff (existing user only)</h2>
              <form onSubmit={handleInvite} className="flex flex-wrap items-end gap-2">
                <label className="block space-y-1 text-sm">
                  <span className="font-medium">User ID (UUID)</span>
                  <Input
                    value={inviteUserId}
                    onChange={(e) => setInviteUserId(e.target.value)}
                    placeholder="00000000-0000-0000-0000-000000000000"
                    disabled={acting}
                  />
                </label>
                <label className="block space-y-1 text-sm">
                  <span className="font-medium">Role</span>
                  <select
                    className="h-9 rounded-xl border border-input bg-surface px-2 text-sm"
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as "admin" | "moderator" | "owner")
                    }
                    disabled={acting}
                  >
                    <option value="moderator">moderator</option>
                    <option value="admin">admin</option>
                    <option value="owner">owner</option>
                  </select>
                </label>
                <Button type="submit" disabled={acting || inviteUserId.trim().length === 0}>
                  {acting ? "Working…" : "Create invitation"}
                </Button>
              </form>
              {inviteToken ? (
                <p className="break-all rounded-xl bg-surface-hover p-3 font-mono text-xs">
                  Invitation link: {new URL(`/login#invite=${encodeURIComponent(inviteToken)}`, config.adminAppUrl).href}
                </p>
              ) : null}
              <p className="text-xs text-ink-muted">
                The invitation can only be accepted by the selected user. They must complete MFA before opening the console.
              </p>
            </CardContent>
          </Card>
          {invitations ? (
            <DataTable
              rows={invitations}
              emptyHint="No invitations yet."
              columns={[
                {
                  key: "inviteeDisplayName",
                  header: "Invitee",
                  render: (r) => `${r.inviteeDisplayName} → ${r.role}`,
                },
                {
                  key: "expiresAt",
                  header: "State",
                  render: (r) =>
                    r.acceptedAt
                      ? "accepted"
                      : r.revokedAt
                        ? "revoked"
                        : Date.parse(r.expiresAt) <= Date.now()
                          ? "expired"
                          : `pending · expires ${new Date(r.expiresAt).toLocaleDateString()}`,
                },
                {
                  key: "id",
                  header: "Actions",
                  render: (r) => !r.acceptedAt && !r.revokedAt && Date.parse(r.expiresAt) > Date.now() ? (
                    <Button size="sm" variant="outline" disabled={acting} onClick={() => setConfirmation({
                      label: `Revoke the invitation for ${r.inviteeDisplayName}?`,
                      execute: () => revokeStaffInvitation(r.id),
                    })}>Revoke invitation</Button>
                  ) : null,
                },
              ]}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
