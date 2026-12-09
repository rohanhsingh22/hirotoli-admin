import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export class AdminErrorBoundary extends Component<
  { children: ReactNode },
  { error: unknown }
> {
  state = { error: null as unknown };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div role="alert" className="page-container">
          <h1 className="page-header-title">Console failed to render</h1>
          <p className="page-header-subtitle mt-1">
            The admin shell recovered by showing this fallback. No admin action was submitted.
          </p>
          <Button className="mt-4" onClick={() => window.location.reload()}>
            Reload console
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
