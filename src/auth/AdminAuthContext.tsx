import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AdminRole } from "@/lib/permissions";
import { hasPermission, type AdminPermission } from "@/lib/permissions";
import { config } from "@/lib/config";
import { clearAccessToken } from "@/lib/auth-token";
import {
  adminGoogleLoginUrl,
  adminLogout,
  fetchAdminMe,
} from "@/api/adminAuth";

interface AdminSession {
  role: AdminRole | null;
  displayName: string;
  username: string | null;
  permissions: string[];
  mfaEnrolled: boolean;
  loading: boolean;
  error: string | null;
}

// Phase 1: real /admin/me session when VITE_USE_MOCK_API=false; local preview
// roles only when the mock flag is on (never creates a backend session).
const AdminAuthContext = createContext<{
  session: AdminSession;
  can: (permission: AdminPermission) => boolean;
  previewAs: (role: AdminRole | null) => void;
  loginWithGoogle: () => void;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}>({
  session: {
    role: null,
    displayName: "",
    username: null,
    permissions: [],
    mfaEnrolled: false,
    loading: false,
    error: null,
  },
  can: () => false,
  previewAs: () => {},
  loginWithGoogle: () => {},
  logout: async () => {},
  refreshMe: async () => {},
});

function isAdminRole(value: unknown): value is AdminRole {
  return value === "owner" || value === "admin" || value === "moderator";
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [previewRole, setPreviewRole] = useState<AdminRole | null>(null);
  const [me, setMe] = useState<{
    role: AdminRole | null;
    displayName: string;
    username: string | null;
    permissions: string[];
    mfaEnrolled: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(!config.useMockApi);
  const [error, setError] = useState<string | null>(null);

  const refreshMe = useCallback(async () => {
    if (config.useMockApi) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminMe();
      if (!isAdminRole(data.role)) {
        setMe(null);
        setError("ADMIN_ACCESS_DENIED");
        return;
      }
      setMe({
        role: data.role,
        displayName: data.displayName,
        username: data.username,
        permissions: data.permissions,
        mfaEnrolled: data.mfaEnrolled,
      });
    } catch (err) {
      const status = (err as { status?: number }).status;
      // 401 = signed out (no session yet); only surface non-auth errors.
      if (status !== 401) {
        setError(err instanceof Error ? err.message : "REQUEST_FAILED");
      }
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (config.useMockApi) return;
    void refreshMe();
  }, [refreshMe]);

  const loginWithGoogle = useCallback(() => {
    window.location.href = adminGoogleLoginUrl();
  }, []);

  const logout = useCallback(async () => {
    await adminLogout();
    clearAccessToken();
    setMe(null);
    setPreviewRole(null);
    if (!config.useMockApi) {
      setLoading(false);
    }
  }, []);

  const previewAs = useCallback((next: AdminRole | null) => {
    if (!config.useMockApi) return;
    setPreviewRole(next);
  }, []);

  const session: AdminSession = useMemo(() => {
    if (config.useMockApi) {
      return {
        role: previewRole,
        displayName: previewRole ? `Preview ${previewRole}` : "",
        username: null,
        permissions: [],
        mfaEnrolled: false,
        loading: false,
        error: null,
      };
    }
    return {
      role: me?.role ?? null,
      displayName: me?.displayName ?? "",
      username: me?.username ?? null,
      permissions: me?.permissions ?? [],
      mfaEnrolled: me?.mfaEnrolled ?? false,
      loading,
      error,
    };
  }, [previewRole, me, loading, error]);

  const can = useCallback(
    (permission: AdminPermission) => {
      if (config.useMockApi) return hasPermission(session.role, permission);
      if (!session.role) return false;
      if (session.permissions.includes("*")) return true;
      return session.permissions.includes(permission);
    },
    [session],
  );

  const value = useMemo(
    () => ({ session, can, previewAs, loginWithGoogle, logout, refreshMe }),
    [session, can, previewAs, loginWithGoogle, logout, refreshMe],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
