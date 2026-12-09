import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { PageHeader } from "@/components/data/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { config } from "@/lib/config";
import type { AdminRole } from "@/lib/permissions";

export function LoginPage() {
  const { previewAs, loginWithGoogle, session } = useAdminAuth();
  const navigate = useNavigate();
  const token = new URLSearchParams(window.location.hash.slice(1)).get("invite");
  const hasInvitation = token !== null && /^inv_[A-Za-z0-9_-]{43}$/.test(token);

  // Mock mode: local permission preview only, never creates a backend session.
  const preview = (role: AdminRole) => {
    previewAs(role);
    navigate("/overview");
  };

  return (
    <div className="mx-auto max-w-lg space-y-6 py-10">
      <PageHeader
        eyebrow="Admin sign in"
        title="HiRotoli Admin Console"
        subtitle="Restricted to provisioned owners, admins and moderators. All access is verified by the backend on every request."
      />
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="h-5 w-5 text-brand" aria-hidden />
            Continue with Google
          </h2>
        </CardHeader>
        <CardContent className="space-y-3">
          {hasInvitation ? (
            <form action={`${config.apiBaseUrl}/admin/auth/start/google/invitation`} method="post" className="space-y-3">
              <input type="hidden" name="token" value={token} />
              <p className="text-sm text-ink-muted">Use the Google account linked to the HiRotoli account that received this invitation.</p>
              <Button className="w-full" type="submit">Accept invitation with Google</Button>
            </form>
          ) : (
            <Button className="w-full" onClick={loginWithGoogle}>Continue with Google</Button>
          )}
          {session.error ? (
            <p role="alert" className="text-xs text-ink-muted">
              Last check: {session.error}. Unknown or unauthorized accounts receive a generic
              access-denied result without an admin session.
            </p>
          ) : (
            <p className="text-xs text-ink-muted">
              MFA is mandatory for privileged sessions. Unknown or unauthorized accounts receive a
              generic access-denied result without an admin session.
            </p>
          )}
          {config.useMockApi ? (
            <div className="rounded-xl border border-dashed border-line p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                Local preview only — no session created
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => preview("owner")}>
                  Preview as owner
                </Button>
                <Button size="sm" variant="outline" onClick={() => preview("admin")}>
                  Preview as admin
                </Button>
                <Button size="sm" variant="outline" onClick={() => preview("moderator")}>
                  Preview as moderator
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
