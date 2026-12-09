import { useState } from "react";
import { useListNoticesQuery, useSendNoticeMutation } from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { config } from "@/lib/config";
import { ActionDialog } from "@/components/data/ActionDialog";

export function AnnouncementsPage() {
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const { currentData: data, error, isLoading, isFetching, refetch } =
    useListNoticesQuery({ limit: "20", cursor: cursors.at(-1) });
  const [send, { isLoading: sending }] = useSendNoticeMutation();
  const [userId, setUserId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ userId: string; title: string; body: string } | null>(null);

  const handlePreview = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFormOk(null);
    const draft = { userId: userId.trim(), title: title.trim(), body: body.trim() };
    if (!draft.title || !draft.body) {
      setFormError("Enter a title and body before previewing.");
      return;
    }
    setPreview(draft);
  };

  const handleSend = async () => {
    if (!preview || sending) return;
    setFormError(null);
    setFormOk(null);
    try {
      await send(preview).unwrap();
      setFormOk("Notice sent — delivery tracked below (readAt when opened).");
      setUserId("");
      setTitle("");
      setBody("");
      setPreview(null);
      if (cursors.length > 1) setCursors([undefined]);
      else void refetch();
    } catch (err) {
      setFormError(normalizeApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Communities"
        title="Announcements"
        subtitle="v1: single-recipient legal notices with delivery feedback. Bulk/scheduled campaigns are deferred."
        actions={
          <Badge variant={config.useMockApi ? "warning" : "success"}>
            {config.useMockApi ? "mock data" : "live API"}
          </Badge>
        }
      />

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Send legal notice (explicit recipient)</h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePreview} className="space-y-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Recipient user ID (UUID)</span>
              <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="00000000-0000-0000-0000-000000000000" required pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}" disabled={sending} />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Title</span>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notice subject" required maxLength={200} disabled={sending} />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Body</span>
              <textarea className="min-h-[96px] w-full rounded-xl border border-input bg-surface p-3 text-sm" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Notice text" required maxLength={2000} disabled={sending} />
            </label>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={sending}>
                Preview notice
              </Button>

            </div>
          </form>
          {preview ? (
            <ActionDialog
              title="Review legal notice"
              description={`Recipient ID: ${preview.userId}`}
              confirmLabel="Send notice"
              pending={sending}
              error={formError}
              onCancel={() => { setFormError(null); setPreview(null); }}
              onConfirm={handleSend}
            >
              <div className="space-y-2 rounded-xl border border-line p-3">
                <h3 className="break-words font-medium">{preview.title}</h3>
                <p className="whitespace-pre-wrap break-words text-sm">{preview.body}</p>
              </div>
            </ActionDialog>
          ) : null}
          {formError && !preview ? <p role="alert" className="mt-2 text-sm">{formError}</p> : null}
          {formOk ? <p role="status" className="mt-2 text-sm">{formOk}</p> : null}
        </CardContent>
      </Card>

      {isLoading || (!data && isFetching) ? <LoadingState label="Loading notice history" /> : null}
      {error ? (
        <ErrorState title="History failed to load" detail={normalizeApiError(error).message} onRetry={() => refetch()} />
      ) : null}
      {data ? (
        <>
          <DataTable
            rows={data.items}
            emptyHint="No notices sent yet."
            columns={[
              { key: "title", header: "Title", render: (r) => <span className="font-medium">{r.title}</span> },
              { key: "recipient", header: "Recipient", render: (r) => <span>{r.recipientDisplayName}<br /><span className="font-mono text-xs text-ink-muted">{r.recipientId.slice(0, 8)}</span></span> },
              { key: "delivered", header: "Delivered", render: (r) => new Date(r.deliveredAt).toLocaleString() },
              { key: "read", header: "Read", render: (r) => (r.readAt ? new Date(r.readAt).toLocaleString() : "unread") },
            ]}
          />
          <div className="flex items-center gap-3">
            <Button size="sm" variant="outline" disabled={isFetching || cursors.length === 1} onClick={() => setCursors((stack) => stack.slice(0, -1))}>Previous</Button>
            <span className="text-sm text-ink-muted">Page {cursors.length}</span>
            <Button size="sm" variant="outline" disabled={isFetching || !data.nextCursor} onClick={() => {
              const next = data.nextCursor;
              if (next) setCursors((stack) => [...stack, next]);
            }}>Next</Button>
          </div>
          <p className="text-xs text-ink-muted">{data.items.length} rows · delivery = notification row; read = recipient opened.</p>
        </>
      ) : null}
    </div>
  );
}
