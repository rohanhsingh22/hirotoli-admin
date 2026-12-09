import { BrowserRouter } from "react-router-dom";
import { AdminProviders } from "@/app/providers";
import { AppRoutes } from "@/app/router";

export function App() {
  return (
    <BrowserRouter>
      <AdminProviders>
        <AppRoutes />
      </AdminProviders>
    </BrowserRouter>
  );
}
