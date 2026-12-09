import { useState } from "react";
import {
  useListChannelMessagesQuery,
  useListThoughtsQuery,
  useRemoveContentMutation,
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
import { config } from "@/lib/config";
import { ActionDialog } from "@/components/data/ActionDialog";

export function ContentPage() {
  const { can } = useAdminAuth();
  const canRemove = can("content.remove");
  const [tab, setTab] = useState<"thoughts" | "messages">("thoughts");
  const [search, setSearch] = useState("");
  const [channelId, setChannelId] = useState("");
  const [applied, setApplied] = useState({ search: "", channelId: "" });
  const [thoughtCursor, setThoughtCursor] = useState<string | undefined>(undefined);
  const [messageCursor, setMessageCursor] = useState<string | undefined>(undefined);
  const [removeReason, setRemoveReason] = useState("");
  const [target, setTarget] = useState<{ kind: "thought" | "channel-message"; id: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionOk, setActionOk] = useState<string | null>(null);

  const thoughts = useListThoughtsQuery(
    { search: applied.search || undefined, limit: "20", cursor: thoughtCursor },
    { skip: tab !== "thoughts" },
  );
  const messages = useListChannelMessagesQuery(
    { channelId: applied.channelId || undefined, limit: "20", cursor: messageCursor },
    { skip: tab !== "messages" },
  );
  const [remove, { isLoading: removing }] = useRemoveContentMutation();

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied({ search: search.trim(), channelId: channelId.trim() });
    setThoughtCursor(undefined);
    setMessageCursor(undefined);
  };

  const selectRemoval = (kind: "thought" | "channel-message", id: string) => {
    setRemoveReason("");
    setActionError(null);
    setActionOk(null);
    setTarget({ kind, id });
  };

  const handleRemove = async () => {
    const reason = removeReason.trim();
    if (!target || !canRemove || !reason || removing) return;
    setActionError(null);
    setActionOk(null);
    try {
      await remove({ ...target, reason }).unwrap();
      setTarget(null);
      setActionOk("Removed — soft-deleted, caches invalidated, audit recorded.");
      setRemoveReason("");
      if (tab === "thoughts") thoughts.refetch();
      else messages.refetch();
    } catch (err) {
      const { code, message } = normalizeApiError(err);
      setActionError(code === "DM_ACCESS_DENIED" ? "Denied: unreported DMs cannot be removed." : message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Safety"
        title="Content"
        subtitle="Text-only Thoughts and public/Toli messages. Reported DMs appear only inside their case — there is no DM browser."
        actions={
          <Badge variant={config.useMockApi ? "warning" : "success"}>
            {config.useMockApi ? "mock data" : "live API"}
          </Badge>
        }
      />

      {target ? (
        <ActionDialog
          title={target.kind === "thought" ? "Remove thought" : "Remove channel message"}
          description={`Content ID: ${target.id}. The removal and reason will be recorded in the audit log.`}
          confirmLabel="Remove content"
          pending={removing}
          disabled={!canRemove || !removeReason.trim()}
          error={actionError}
          onCancel={() => { setTarget(null); setActionError(null); }}
          onConfirm={handleRemove}
        >
          <label className="block space-y-1 text-sm">
            <span>Reason for removal</span>
            <textarea
              className="block min-h-24 w-full rounded-xl border border-input bg-surface p-3"
              value={removeReason}
              onChange={(event) => setRemoveReason(event.target.value)}
              maxLength={500}
              disabled={removing}
            />
          </label>
        </ActionDialog>
      ) : null}
      <div className="flex gap-2">
        <Button size="sm" variant={tab === "thoughts" ? "default" : "outline"} onClick={() => setTab("thoughts")}>
          Thoughts
        </Button>
        <Button size="sm" variant={tab === "messages" ? "default" : "outline"} onClick={() => setTab("messages")}>
          Channel messages
        </Button>
      </div>

      <form
        onSubmit={applyFilters}
        className="flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-surface p-4"
      >
        {tab === "thoughts" ? (
          <label className="block min-w-[200px] flex-1 space-y-1 text-sm">
            <span className="font-medium">Search Thoughts</span>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="text contains…" />
          </label>
        ) : (
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Channel ID (optional)</span>
            <Input value={channelId} onChange={(e) => setChannelId(e.target.value)} placeholder="uuid — empty lists recent" />
          </label>
        )}
        <Button type="submit" size="sm">
          Apply
        </Button>
      </form>

      {actionError ? (
        <p role="alert" className="rounded-xl border border-line bg-surface p-3 text-sm">
          {actionError}
        </p>
      ) : null}
      {actionOk ? (
        <p role="status" className="rounded-xl border border-line bg-surface p-3 text-sm">
          {actionOk}
        </p>
      ) : null}

      {tab === "thoughts" ? (
        <>
          {thoughts.isLoading ? <LoadingState label="Loading thoughts" /> : null}
          {thoughts.error ? (
            <ErrorState title="Thoughts failed to load" detail={normalizeApiError(thoughts.error).message} onRetry={() => thoughts.refetch()} />
          ) : null}
          {thoughts.data ? (
            <>
              <DataTable
                rows={thoughts.data.items}
                emptyHint="No thoughts match."
                columns={[
                  { key: "body", header: "Thought", render: (r) => <span className="line-clamp-3">{r.body}</span> },
                  { key: "author", header: "Author", render: (r) => `@${r.authorUsername}` },
                  { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                  {
                    key: "actions",
                    header: "Remove",
                    render: (r) => (
                      <Button size="sm" variant="destructive" disabled={!canRemove || removing} title={canRemove ? "content.remove" : "Requires content.remove"} onClick={() => selectRemoval("thought", r.id)}>
                        Remove
                      </Button>
                    ),
                  },
                ]}
              />
              {target ? (
        <ActionDialog
          title={target.kind === "thought" ? "Remove thought" : "Remove channel message"}
          description={`Content ID: ${target.id}. The removal and reason will be recorded in the audit log.`}
          confirmLabel="Remove content"
          pending={removing}
          disabled={!canRemove || !removeReason.trim()}
          error={actionError}
          onCancel={() => { setTarget(null); setActionError(null); }}
          onConfirm={handleRemove}
        >
          <label className="block space-y-1 text-sm">
            <span>Reason for removal</span>
            <textarea
              className="block min-h-24 w-full rounded-xl border border-input bg-surface p-3"
              value={removeReason}
              onChange={(event) => setRemoveReason(event.target.value)}
              maxLength={500}
              disabled={removing}
            />
          </label>
        </ActionDialog>
      ) : null}
      <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={!thoughts.data.hasMore} onClick={() => thoughts.data?.nextCursor && setThoughtCursor(thoughts.data.nextCursor)}>
                  Next page
                </Button>
                {thoughtCursor ? (
                  <Button size="sm" variant="outline" onClick={() => setThoughtCursor(undefined)}>
                    Reset
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </>
      ) : (
        <>
          {messages.isLoading ? <LoadingState label="Loading messages" /> : null}
          {messages.error ? (
            <ErrorState title="Messages failed to load" detail={normalizeApiError(messages.error).message} onRetry={() => messages.refetch()} />
          ) : null}
          {messages.data ? (
            <>
              <DataTable
                rows={messages.data.items}
                emptyHint="No messages match."
                columns={[
                  { key: "body", header: "Message", render: (r) => <span className="line-clamp-3">{r.body}</span> },
                  { key: "channel", header: "Channel", render: (r) => `#${r.channelSlug}` },
                  { key: "sender", header: "Sender", render: (r) => r.senderDisplayName },
                  { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                  {
                    key: "actions",
                    header: "Remove",
                    render: (r) => (
                      <Button size="sm" variant="destructive" disabled={!canRemove || removing} title={canRemove ? "content.remove" : "Requires content.remove"} onClick={() => selectRemoval("channel-message", r.id)}>
                        Remove
                      </Button>
                    ),
                  },
                ]}
              />
              {target ? (
        <ActionDialog
          title={target.kind === "thought" ? "Remove thought" : "Remove channel message"}
          description={`Content ID: ${target.id}. The removal and reason will be recorded in the audit log.`}
          confirmLabel="Remove content"
          pending={removing}
          disabled={!canRemove || !removeReason.trim()}
          error={actionError}
          onCancel={() => { setTarget(null); setActionError(null); }}
          onConfirm={handleRemove}
        >
          <label className="block space-y-1 text-sm">
            <span>Reason for removal</span>
            <textarea
              className="block min-h-24 w-full rounded-xl border border-input bg-surface p-3"
              value={removeReason}
              onChange={(event) => setRemoveReason(event.target.value)}
              maxLength={500}
              disabled={removing}
            />
          </label>
        </ActionDialog>
      ) : null}
      <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={!messages.data.hasMore} onClick={() => messages.data?.nextCursor && setMessageCursor(messages.data.nextCursor)}>
                  Next page
                </Button>
                {messageCursor ? (
                  <Button size="sm" variant="outline" onClick={() => setMessageCursor(undefined)}>
                    Reset
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
