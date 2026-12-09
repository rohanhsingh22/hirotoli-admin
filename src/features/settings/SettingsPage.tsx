import { useEffect, useState } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { ErrorState, EmptyState, LoadingState } from "@/components/data/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { config } from "@/lib/config";
import { fetchMfaStatus, listAdminSessions, revokeAdminSession } from "@/api/adminAuth";
import type { AdminMfaStatus, AdminSessionRow } from "@/types/admin";

export function SettingsPage() {
  const { session, logout } = useAdminAuth();
  const [mfa, setMfa] = useState<AdminMfaStatus | null>(null);
  const [sessions, setSessions] = useState<AdminSessionRow[] | null>(null);
  const [loading, setLoading] = useState(!config.useMockApi);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (config.useMockApi) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [status, rows] = await Promise.all([fetchMfaStatus(), listAdminSessions()]);
      setMfa(status);
      setSessions(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRevoke = async (id: string) => {
    try {
      await revokeAdminSession(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Settings"
        subtitle="Account, MFA, security sessions and preferences. Enforced server-side."
      />
      <Card>
        <CardContent className="space-y-2">
          <p className="text-sm">
            Signed in as <strong>{session.displayName || "—"}</strong>
            {session.username ? ` (@${session.username})` : ""} · role{" "}
            <strong>{session.role ?? "signed out"}</strong>
          </p>
          <p className="text-xs text-ink-muted">
            Admin idle 30 min, absolute 12 h, access token 10 min. Social sessions never authorize
            admin routes. Role demotion revokes all admin sessions across instances.
          </p>
          {!config.useMockApi && session.role ? (
            <Button variant="outline" size="sm" onClick={() => logout()}>
              Sign out everywhere on this device
            </Button>
          ) : null}
        </CardContent>
      </Card>
      {config.useMockApi ? (
        <EmptyState
          title="Live security data needs the backend"
          hint="Set VITE_USE_MOCK_API=false and complete MFA to see enrollment status and active sessions."
        />
      ) : null}
      {loading ? <LoadingState label="Loading security settings" /> : null}
      {error ? <ErrorState title="Settings failed to load" detail={error} onRetry={load} /> : null}
      {!config.useMockApi && mfa ? (
        <Card>
          <CardContent>
            <p className="text-sm">
              MFA: <strong>{mfa.enrolled ? "enrolled" : "not enrolled"}</strong> · recovery codes
              remaining: {mfa.recoveryCodesRemaining}
            </p>
          </CardContent>
        </Card>
      ) : null}
      {!config.useMockApi && sessions ? (
        <DataTable
          rows={sessions}
          emptyHint="No active admin sessions."
          columns={[
            {
              key: "id",
              header: "Session",
              render: (r) => (
                <div>
                  <p className="font-mono text-xs">
                    {r.id.slice(0, 8)}…{r.current ? " · current" : ""}
                  </p>
                  <p className="text-xs text-ink-muted">
                    last seen {new Date(r.lastSeenAt).toLocaleString()}
                  </p>
                </div>
              ),
            },
            {
              key: "expiresAt",
              header: "Expires",
              render: (r) => new Date(r.expiresAt).toLocaleString(),
            },
            {
              key: "revokedAt",
              header: "Actions",
              render: (r) =>
                r.revokedAt ? (
                  "revoked"
                ) : (
                  <Button size="sm" variant="outline" onClick={() => handleRevoke(r.id)}>
                    Revoke
                  </Button>
                ),
            },
          ]}
        />
      ) : null}
    </div>
  );
}
