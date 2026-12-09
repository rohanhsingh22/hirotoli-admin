import { useState } from "react";
import {
  useGetChannelMetricsQuery,
  useListChannelsQuery,
  useSaveChannelMutation,
} from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/data/StatusBadge";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { config } from "@/lib/config";

export function ChannelsPage() {
  const { can } = useAdminAuth();
  const canWrite = can("channels.write");
  const { data, error, isLoading, refetch } = useListChannelsQuery();
  const [save, { isLoading: saving }] = useSaveChannelMutation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const metrics = useGetChannelMetricsQuery(selectedId ?? "", { skip: !selectedId });
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [type, setType] = useState("general");
  const [visibility, setVisibility] = useState("public");
  const [isActive, setIsActive] = useState(true);

  const openCreate = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setType("general");
    setVisibility("public");
    setIsActive(true);
    setFormError(null);
    setFormOk(null);
  };

  const openEdit = (id: string) => {
    const c = data?.find((r) => r.id === id);
    if (!c) return;
    setEditingId(id);
    setName(c.name);
    setSlug(c.slug);
    setType(c.type);
    setVisibility(c.visibility);
    setIsActive(c.isActive);
    setFormError(null);
    setFormOk(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormOk(null);
    try {
      await save({
        id: editingId ?? undefined,
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        type,
        visibility,
        isActive,
      }).unwrap();
      setFormOk(editingId ? "Channel updated — caches invalidated, audit recorded." : "Channel created.");
      openCreate();
      refetch();
    } catch (err) {
      const { code, message } = normalizeApiError(err);
      setFormError(
        code === "TOLI_CHANNEL_PROTECTED"
          ? "Protected Toli room: slug/type cannot change (would orphan membership). Rename only."
          : code === "TOLI_CHANNEL_MANAGED"
            ? "Toli rooms are seed-managed — create a public/language room instead."
            : message,
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Communities"
        title="Public channels"
        subtitle="Room list with activity. Toli rooms are protected system resources — slug/type locked."
        actions={
          <Badge variant={config.useMockApi ? "warning" : "success"}>
            {config.useMockApi ? "mock data" : "live API"}
          </Badge>
        }
      />

      {isLoading ? <LoadingState label="Loading channels" /> : null}
      {error ? (
        <ErrorState title="Channels failed to load" detail={normalizeApiError(error).message} onRetry={() => refetch()} />
      ) : null}

      {data ? (
        <DataTable
          rows={data}
          emptyHint="No channels yet."
          columns={[
            { key: "name", header: "Channel", render: (r) => <span><span className="font-medium">{r.name}</span><br /><span className="font-mono text-xs text-ink-muted">#{r.slug}</span></span> },
            { key: "type", header: "Type", render: (r) => (r.systemManaged ? <StatusBadge status="protected" /> : <span>{r.type}</span>) },
            { key: "status", header: "Status", render: (r) => <StatusBadge status={r.isActive ? "active" : "disabled"} /> },
            { key: "messages", header: "Active msgs", render: (r) => String(r.activeMessages) },
            {
              key: "actions",
              header: "Inspect",
              render: (r) => (
                <span className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSelectedId(r.id)}>Metrics</Button>
                  {canWrite ? <Button size="sm" variant="outline" onClick={() => openEdit(r.id)}>Edit</Button> : null}
                </span>
              ),
            },
          ]}
        />
      ) : null}

      {selectedId ? (
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">Channel metrics</h2>
          </CardHeader>
          <CardContent>
            {metrics.isLoading ? <LoadingState label="Loading metrics" /> : null}
            {metrics.error ? (
              <ErrorState title="Metrics failed" detail={normalizeApiError(metrics.error).message} onRetry={() => metrics.refetch()} />
            ) : null}
            {metrics.data ? (
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <p>Total: {metrics.data.messages.total}</p>
                <p>Active: {metrics.data.messages.active}</p>
                <p>Deleted: {metrics.data.messages.deleted}</p>
                <p>Last 7d: {metrics.data.messages.last7d}</p>
                <p>Reports: {metrics.data.reports}</p>
              </div>
            ) : null}
            <Button size="sm" variant="outline" className="mt-2" onClick={() => setSelectedId(null)}>Close</Button>
          </CardContent>
        </Card>
      ) : null}

      {canWrite ? (
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold">{editingId ? "Edit channel" : "Create channel"}</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="flex flex-wrap items-end gap-2">
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Name</span>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="General" required maxLength={80} />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Slug {editingId ? "(locked on Toli rooms)" : ""}</span>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="general" required maxLength={80} pattern="[a-z0-9-]+" />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Type</span>
                <select className="h-11 rounded-xl border border-input bg-surface px-2 text-sm" value={type} onChange={(e) => setType(e.target.value)}>
                  {["general", "language", "age", "region"].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label className="block space-y-1 text-sm">
                <span className="font-medium">Visibility</span>
                <select className="h-11 rounded-xl border border-input bg-surface px-2 text-sm" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                  <option value="public">public</option>
                  <option value="private">private</option>
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
              </label>
              <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : editingId ? "Update" : "Create"}</Button>
              {editingId ? <Button type="button" size="sm" variant="outline" onClick={openCreate}>Cancel</Button> : null}
            </form>
            {formError ? <p role="alert" className="mt-2 text-sm">{formError}</p> : null}
            {formOk ? <p role="status" className="mt-2 text-sm">{formOk}</p> : null}
          </CardContent>
        </Card>
      ) : (
        <p className="text-xs text-ink-muted">Read-only for your role (requires channels.write to create/edit).</p>
      )}
    </div>
  );
}
