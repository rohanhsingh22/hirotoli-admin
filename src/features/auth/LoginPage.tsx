import { ArrowRight, KeyRound, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { Button } from "@/components/ui/button";
import { config } from "@/lib/config";
import type { AdminRole } from "@/lib/permissions";

const PREVIEW_ROLES: AdminRole[] = ["owner", "admin", "moderator"];

export function LoginPage() {
  const { previewAs, loginWithGoogle, session } = useAdminAuth();
  const navigate = useNavigate();
  const token = new URLSearchParams(window.location.hash.slice(1)).get("invite");
  const hasInvitation = token !== null && /^inv_[A-Za-z0-9_-]{43}$/.test(token);

  const preview = (role: AdminRole) => {
    previewAs(role);
    navigate("/overview");
  };

  return (
    <div className="auth-login">
      <div>
        <p className="auth-eyebrow">{hasInvitation ? "Staff invitation" : "Staff sign-in"}</p>
        <h1>{hasInvitation ? "Accept your invitation" : "HiRotoli Admin Console"}</h1>
        <p className="auth-description">
          {hasInvitation
            ? "Continue with the Google account linked to the HiRotoli profile named in your invitation."
            : "Sign in with the Google account linked to your HiRotoli staff profile."}
        </p>
      </div>
      {hasInvitation ? (
        <form action={`${config.apiBaseUrl}/admin/auth/start/google/invitation`} method="post">
          <input type="hidden" name="token" value={token} />
          <Button size="lg" className="auth-submit w-full" type="submit">
            Accept invitation with Google <ArrowRight size={18} aria-hidden />
          </Button>
        </form>
      ) : (
        <Button size="lg" className="auth-submit w-full" onClick={loginWithGoogle}>
          Continue with Google <ArrowRight size={18} aria-hidden />
        </Button>
      )}
      {session.error ? (
        <div className="auth-message auth-message-error" role="alert">
          <ShieldAlert size={18} aria-hidden /><span>Session check failed. {session.error}</span>
        </div>
      ) : (
        <div className="auth-message">
          <KeyRound size={18} aria-hidden /><span>Your authenticator or a recovery code is required after Google sign-in.</span>
        </div>
      )}
      {config.useMockApi ? (
        <div className="auth-preview">
          <p>Preview a staff role</p>
          <div>{PREVIEW_ROLES.map((role) => (
            <Button key={role} size="sm" variant="outline" onClick={() => preview(role)}>
              Preview as {role}
            </Button>
          ))}</div>
        </div>
      ) : null}
    </div>
  );
}
