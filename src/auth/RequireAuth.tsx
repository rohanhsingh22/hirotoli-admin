import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import type { AdminPermission } from "@/lib/permissions";
import { LoadingState } from "@/components/data/States";

export function RequireAuth({
  children,
  permission,
}: {
  children: ReactNode;
  permission?: AdminPermission;
}) {
  const { session, can } = useAdminAuth();
  const location = useLocation();

  if (session.loading) {
    return <LoadingState label="Verifying admin session…" />;
  }
  if (!session.role) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (permission && !can(permission)) {
    return <Navigate to="/access-denied" replace />;
  }
  return <>{children}</>;
}
