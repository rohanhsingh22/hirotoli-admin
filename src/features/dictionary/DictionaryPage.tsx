import { useState } from "react";
import {
  useDeleteBannedWordMutation,
  useListBannedWordsQuery,
  usePreviewBannedWordsMutation,
  useSaveBannedWordMutation,
} from "@/api/adminApi";
import { normalizeApiError } from "@/api/baseApi";
import { PageHeader } from "@/components/data/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/data/StatusBadge";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { config } from "@/lib/config";

export function DictionaryPage() {
  const { data, error, isLoading, refetch } = useListBannedWordsQuery();
  const [save, { isLoading: saving }] = useSaveBannedWordMutation();
  const [remove, { isLoading: removing }] = useDeleteBannedWordMutation();
  const [preview, { data: previewResult, error: previewError, isLoading: previewing, reset: resetPreview }] =
    usePreviewBannedWordsMutation();
  const [search, setSearch] = useState("");
  const [word, setWord] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [testText, setTestText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [formOk, setFormOk] = useState<string | null>(null);

  const filtered = (data ?? []).filter((r) =>
    search.trim() ? r.word.toLowerCase().includes(search.trim().toLowerCase()) : true,
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormOk(null);
    try {
      await save({ word: word.trim().toLowerCase(), severity }).unwrap();
      setFormOk("Rule created — enforcement reads the DB on every message, so it is live immediately.");
      setWord("");
      refetch();
    } catch (err) {
      setFormError(normalizeApiError(err).message);
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    setFormError(null);
    try {
      await save({ id, isActive: !isActive }).unwrap();
      refetch();
    } catch (err) {
      setFormError(normalizeApiError(err).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this rule? Audited.")) return;
    try {
      await remove(id).unwrap();
      refetch();
    } catch (err) {
      setFormError(normalizeApiError(err).message);
    }
  };

  const handlePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    resetPreview();
    if (!testText.trim()) return;
    try {
      await preview(testText).unwrap();
    } catch {
      // The preview card displays the mutation error.
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Safety"
        title="Banned words"
        subtitle="Active rules mask banned words with one asterisk per letter in new chat messages."
        actions={
          <Badge variant={config.useMockApi ? "warning" : "success"}>
            {config.useMockApi ? "mock data" : "live API"}
          </Badge>
        }
      />

      <div className="flex flex-wrap items-end gap-2">
        <label className="block min-w-[200px] flex-1 space-y-1 text-sm">
          <span className="font-medium">Search rules</span>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="filter by word…" />
        </label>
      </div>

      {isLoading ? <LoadingState label="Loading rules" /> : null}
      {error ? (
        <ErrorState title="Rules failed to load" detail={normalizeApiError(error).message} onRetry={() => refetch()} />
      ) : null}
      {data ? (
        <DataTable
          rows={filtered}
          emptyHint="No rules match."
          columns={[
            { key: "word", header: "Word", render: (r) => <span className="font-mono text-xs">{r.word}</span> },
            { key: "severity", header: "Severity", render: (r) => <StatusBadge status={r.severity} /> },
            { key: "active", header: "Active", render: (r) => (r.isActive ? "yes" : "no") },
            {
              key: "actions",
              header: "Actions",
              render: (r) => (
                <span className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => handleToggle(r.id, r.isActive)}>
                    {r.isActive ? "Disable" : "Enable"}
                  </Button>
                  <Button size="sm" variant="destructive" disabled={removing} onClick={() => handleDelete(r.id)}>
                    Delete
                  </Button>
                </span>
              ),
            },
          ]}
        />
      ) : null}

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Add rule</h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="flex flex-wrap items-end gap-2">
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Word / phrase</span>
              <Input value={word} onChange={(e) => setWord(e.target.value)} placeholder="spam" required maxLength={80} />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">Severity</span>
              <select className="h-11 rounded-xl border border-input bg-surface px-2 text-sm" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
            </label>
            <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving…" : "Add rule"}</Button>
          </form>
          {formError ? <p role="alert" className="mt-2 text-sm">{formError}</p> : null}
          {formOk ? <p role="status" className="mt-2 text-sm">{formOk}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Preview test (no write)</h2>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePreview} className="flex flex-wrap items-end gap-2">
            <label className="block min-w-[240px] flex-1 space-y-1 text-sm">
              <span className="font-medium">Test text</span>
              <Input value={testText} onChange={(e) => setTestText(e.target.value)} placeholder="Type a chat message to preview" maxLength={2000} />
            </label>
            <Button type="submit" size="sm" disabled={previewing}>{previewing ? "Checking…" : "Test"}</Button>
          </form>
          {previewResult ? (
            <div className="mt-2 space-y-2 text-sm">
              <p>{previewResult.matches.length > 0
                ? `Matched rules: ${previewResult.matches.map((m) => `${m.word} (${m.severity})`).join(", ")}`
                : `No match (${previewResult.rulesChecked} active rules checked).`}</p>
              {previewResult.maskedText !== undefined ? (
                <p className="whitespace-pre-wrap break-words rounded-xl bg-surface-hover p-3">
                  <span className="font-medium">Chat message preview</span><br />{previewResult.maskedText}
                </p>
              ) : null}
            </div>
          ) : null}
          {previewError ? <p role="alert" className="mt-2 text-sm">{normalizeApiError(previewError).message}</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
