import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/data/PageHeader";
import { ErrorState, PermissionDeniedState } from "@/components/data/States";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { confirmMfaEnroll, startMfaSetup, verifyMfaCode } from "@/api/adminAuth";
import type { MfaSetupResult } from "@/types/admin";

export function AuthCallbackPage() {
  // Admin OAuth callback is handled server-side: the API exchanges the code,
  // sets the short-lived MFA-pending cookie and redirects to /mfa, /mfa/setup
  // or /access-denied. This route only catches direct visits or misconfigured
  // callback URLs.
  return (
    <div className="mx-auto max-w-lg space-y-6 py-10">
      <PageHeader
        eyebrow="Admin sign in"
        title="Completing sign in…"
        subtitle="The API validates OAuth state and callback origin, then requires MFA before any admin session is created."
      />
      <Card>
        <CardContent>
          <p className="text-sm text-ink-muted">
            If you reached this page directly, start again from sign in. OAuth callbacks never carry
            tokens in the URL and are never trusted without server verification.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/login">Back to sign in</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function CodeForm({
  label,
  pending,
  error,
  onSubmit,
}: {
  label: string;
  pending: boolean;
  error: string | null;
  onSubmit: (code: string) => void;
}) {
  const [code, setCode] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(code);
      }}
    >
      <label className="block space-y-1 text-sm">
        <span className="font-medium">{label}</span>
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="text"
          autoComplete="one-time-code"
          placeholder="123456 or recovery code"
          disabled={pending}
        />
      </label>
      {error ? <ErrorState title="Verification failed" detail={error} /> : null}
      <Button type="submit" className="w-full" disabled={pending || code.trim().length === 0}>
        {pending ? "Verifying…" : "Verify"}
      </Button>
    </form>
  );
}

export function MfaPage() {
  const { refreshMe } = useAdminAuth();
  const navigate = useNavigate();
  const [setup, setSetup] = useState<MfaSetupResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSetupRoute =
    typeof window !== "undefined" && window.location.pathname.includes("/mfa/setup");

  const handleSetup = async () => {
    setPending(true);
    setError(null);
    try {
      const result = await startMfaSetup();
      setSetup(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    } finally {
      setPending(false);
    }
  };

  const handleVerify = async (code: string, enroll: boolean) => {
    setPending(true);
    setError(null);
    try {
      if (enroll) {
        await confirmMfaEnroll(code);
      } else {
        await verifyMfaCode(code);
      }
      await refreshMe();
      navigate("/overview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "REQUEST_FAILED");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6 py-10">
      <PageHeader
        eyebrow="Multi-factor authentication"
        title="Verify it is you"
        subtitle="TOTP authenticator plus single-use recovery codes. Server-verified, rate-limited and replay-resistant."
      />
      <Card>
        <CardContent className="space-y-4">
          {isSetupRoute || setup ? (
            <div className="space-y-3">
              {!setup ? (
                <>
                  <p className="text-sm text-ink-muted">
                    First privileged login enrolls MFA. Generate a secret, add it to your
                    authenticator app, then confirm with a 6-digit code.
                  </p>
                  <Button className="w-full" onClick={handleSetup} disabled={pending}>
                    {pending ? "Generating…" : "Generate authenticator secret"}
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-ink-muted">
                    Use the setup key below to add a time-based account in your authenticator app. Save the recovery codes offline, then
                    confirm enrollment below. The secret is shown once.
                  </p>
                  <p className="break-all rounded-xl bg-surface-hover p-3 font-mono text-xs">
                    {setup.otpauthUri}
                  </p>
                  <p className="break-all font-mono text-xs">Secret: {setup.secret}</p>
                  <div className="rounded-xl border border-line p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                      Recovery codes (single-use)
                    </p>
                    <ul className="mt-1 grid grid-cols-2 gap-1 font-mono text-xs">
                      {setup.recoveryCodes.map((code) => (
                        <li key={code}>{code}</li>
                      ))}
                    </ul>
                  </div>
                  <CodeForm
                    label="Confirm with a 6-digit code"
                    pending={pending}
                    error={error}
                    onSubmit={(code) => handleVerify(code, true)}
                  />
                </>
              )}
              {error && !setup ? <ErrorState title="Setup failed" detail={error} /> : null}
            </div>
          ) : (
            <CodeForm
              label="Authenticator or recovery code"
              pending={pending}
              error={error}
              onSubmit={(code) => handleVerify(code, false)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AccessDeniedPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Security"
        title="Access denied"
        subtitle="Generic result for unknown or unauthorized accounts. No admin session is created."
      />
      <PermissionDeniedState />
      <Button asChild variant="outline">
        <Link to="/login">Back to sign in</Link>
      </Button>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Console" title="Page not found" subtitle="The requested admin route does not exist." />
      <Button asChild variant="outline">
        <Link to="/overview">Go to overview</Link>
      </Button>
    </div>
  );
}
