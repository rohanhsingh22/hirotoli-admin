import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Copy, KeyRound } from "lucide-react";
import { PageHeader } from "@/components/data/PageHeader";
import { ErrorState } from "@/components/data/States";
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
            <Link to="/login"><ArrowLeft size={15} aria-hidden /> Back to sign-in</Link>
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
  recoveryAllowed = false,
}: {
  label: string;
  pending: boolean;
  error: string | null;
  onSubmit: (code: string) => void;
  recoveryAllowed?: boolean;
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
          inputMode={recoveryAllowed ? "text" : "numeric"}
          autoComplete="one-time-code"
          placeholder={recoveryAllowed ? "Six-digit or recovery code" : "Six-digit code"}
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
  const [copyStatus, setCopyStatus] = useState("");
  const isSetupRoute = useLocation().pathname === "/mfa/setup";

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
        title={isSetupRoute ? "Set up your authenticator" : "Verify your sign-in"}
        subtitle={isSetupRoute ? "Connect an authenticator app to protect your staff account." : "Enter the current six-digit code from your authenticator app or use a recovery code."}
      />
      <Card>
        <CardContent className="space-y-4">
          {isSetupRoute || setup ? (
            <div className="space-y-3">
              {!setup ? (
                <>
                  <p className="text-sm text-ink-muted">
                    Generate a setup key, add it as a time-based account in your authenticator app, then confirm with its six-digit code.
                  </p>
                  <Button className="w-full" onClick={handleSetup} disabled={pending}>
                    <KeyRound size={16} aria-hidden /> {pending ? "Generating…" : "Generate setup key"}
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-ink-muted">
                    Use the setup key below to add a time-based account in your authenticator app. Save the recovery codes offline, then
                    confirm enrollment below. The secret is shown once.
                  </p>
                  <div className="rounded-lg border border-line bg-surface-muted p-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold">Setup key</p>
                      <Button type="button" variant="ghost" size="sm" onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(setup.secret);
                          setCopyStatus("Setup key copied.");
                        } catch {
                          setCopyStatus("Select the setup key to copy it manually.");
                        }
                      }}><Copy size={14} aria-hidden /> Copy</Button>
                    </div>
                    <code className="block select-all break-all text-sm">{setup.secret}</code>
                    {copyStatus ? <p role="status" className="mt-1 text-xs text-ink-muted">{copyStatus}</p> : null}
                  </div>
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
              recoveryAllowed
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
        subtitle="We could not verify access to the admin console."
      />
      <p className="text-sm text-ink-muted">Check that you chose the Google account linked to your staff profile, or ask an owner to confirm your access.</p>
      <Button asChild variant="outline">
        <Link to="/login"><ArrowLeft size={15} aria-hidden /> Back to sign-in</Link>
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
