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

export function AnnouncementsPage() {
  const { data, error, isLoading, refetch } = useListNoticesQuery({ limit: "20" });
  const [send, { isLoading: sending }] = useSendNoticeMutation();
  const [userId, setUserId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setFormError(null);
    setFormOk(null);
    try {
      await send({ userId: userId.trim(), title: title.trim(), body: body.trim() }).unwrap();
      setFormOk("Notice sent — delivery tracked below (readAt when opened).");
      setUserId("");
      setTitle("");
      setBody("");
      setConfirming(false);
      refetch();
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
          <form onSubmit={handleSend} className="space-y-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Recipient user ID (UUID)</span>
              <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="00000000-0000-0000-0000-000000000000" required disabled={sending} />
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
                {sending ? "Sending…" : confirming ? `Confirm send to ${userId.slice(0, 8)}…` : "Preview & confirm"}
              </Button>
              {confirming ? (
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirming(false)}>Back</Button>
              ) : null}
            </div>
          </form>
          {formError ? <p role="alert" className="mt-2 text-sm">{formError}</p> : null}
          {formOk ? <p role="status" className="mt-2 text-sm">{formOk}</p> : null}
        </CardContent>
      </Card>

      {isLoading ? <LoadingState label="Loading notice history" /> : null}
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
          <p className="text-xs text-ink-muted">{data.items.length} rows · delivery = notification row; read = recipient opened.</p>
        </>
      ) : null}
    </div>
  );
}
