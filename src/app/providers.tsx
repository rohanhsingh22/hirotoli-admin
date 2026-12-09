import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { store } from "@/app/store";
import { AdminAuthProvider } from "@/auth/AdminAuthContext";
import { AdminErrorBoundary } from "@/app/error-boundary";

export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <AdminAuthProvider>
        <AdminErrorBoundary>{children}</AdminErrorBoundary>
      </AdminAuthProvider>
    </Provider>
  );
}
