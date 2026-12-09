import { useState } from "react";
import { useGetEconomyQuery, useGetHomeSupportQuery, useGetRewardCatalogQuery,
  useGrantRewardMutation, useRemoveHomeParticipantMutation } from "@/api/accountSupportApi";
import { normalizeApiError } from "@/api/baseApi";
import { useAdminAuth } from "@/auth/AdminAuthContext";
import { ActionDialog } from "@/components/data/ActionDialog";
import { DataTable } from "@/components/data/DataTable";
import { ErrorState, LoadingState } from "@/components/data/States";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { config } from "@/lib/config";
import type { AdminUserDetail } from "@/types/admin";

export function AccountSupport({ user }: { user: AdminUserDetail }) {
  const { can } = useAdminAuth();
  if (config.useMockApi) return null;
  return (
    <>
      {can("home.support") ? <HomePanel user={user} /> : null}
      {can("economy.read") ? <EconomyPanel user={user} /> : null}
    </>
  );
}

function HomePanel({ user }: { user: AdminUserDetail }) {
  const { data, error, isLoading, refetch } = useGetHomeSupportQuery(user.id);
  const [remove, { isLoading: removing, error: removeError, reset }] = useRemoveHomeParticipantMutation();
  const [target, setTarget] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [removed, setRemoved] = useState(false);

  const confirm = async () => {
    if (!target || !reason.trim() || removing) return;
    try {
      await remove({ id: user.id, homeId: target, reason: reason.trim() }).unwrap();
      setTarget(null);
      setRemoved(true);
    } catch {
      // The dialog displays the mutation error.
    }
  };

  return (
    <Card>
      <CardHeader><h2 className="font-semibold">Home and voice</h2></CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isLoading ? <LoadingState label="Checking Home membership" /> : null}
        {error ? <ErrorState title="Home support unavailable" detail={normalizeApiError(error).message} onRetry={refetch} /> : null}
        {data ? (
          <>
            <dl className="grid gap-2 sm:grid-cols-2">
              <div><dt className="text-ink-muted">Home feature</dt><dd>{data.enabled ? "Enabled" : "Disabled"}</dd></div>
              <div><dt className="text-ink-muted">Voice provider</dt><dd>{data.voiceConfigured ? "Configured" : "Unconfigured"}</dd></div>
              <div><dt className="text-ink-muted">Visit audience</dt><dd>{data.visitAudience.replaceAll("_", " ")}</dd></div>
              <div><dt className="text-ink-muted">Membership</dt><dd>{data.membership?.role.toLowerCase() ?? "No active Home"}</dd></div>
              <div><dt className="text-ink-muted">Pending invitations</dt><dd>{data.pendingInvitations}</dd></div>
              <div><dt className="text-ink-muted">Pending join requests</dt><dd>{data.pendingJoinRequests}</dd></div>
            </dl>
            {data.membership?.role === "PARTICIPANT" && user.role === "user" ? (
              <Button variant="outline" onClick={() => {
                if (!data.membership) return;
                setReason(""); setRemoved(false); reset(); setTarget(data.membership.homeId);
              }}>Remove from Home</Button>
            ) : null}
          </>
        ) : null}
        {removed ? <p role="status">Participant removed.</p> : null}
        {target ? (
          <ActionDialog
            title={`Remove ${user.displayName} from Home`}
            description="This ends their membership and disconnects their voice session. The Home closes if only its owner remains."
            confirmLabel="Remove participant" pending={removing} disabled={!reason.trim()}
            error={removeError ? normalizeApiError(removeError).message : null}
            onCancel={() => setTarget(null)} onConfirm={confirm}
          >
            <label className="block space-y-1">Audit reason
              <Input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} disabled={removing} />
            </label>
          </ActionDialog>
        ) : null}
      </CardContent>
    </Card>
  );
}

function EconomyPanel({ user }: { user: AdminUserDetail }) {
  const { can } = useAdminAuth();
  const { data, error, isLoading, refetch } = useGetEconomyQuery(user.id);
  const [grant, { isLoading: granting, error: grantError, reset }] = useGrantRewardMutation();
  const [draftKey, setDraftKey] = useState<string | null>(null);
  const [kind, setKind] = useState<"coins" | "item">("coins");
  const [amount, setAmount] = useState("");
  const [itemId, setItemId] = useState("");
  const [reason, setReason] = useState("");
  const [granted, setGranted] = useState(false);
  const catalog = useGetRewardCatalogQuery(undefined, { skip: !draftKey || kind !== "item" });
  const quantity = Number(amount);
  const valid = Boolean(reason.trim() && (kind === "coins"
    ? Number.isInteger(quantity) && quantity >= 1 && quantity <= 1000
    : itemId));

  const confirm = async () => {
    if (!draftKey || !valid || granting) return;
    const common = { requestId: draftKey, reason: reason.trim() };
    try {
      await grant({
        id: user.id,
        reward: kind === "coins" ? { ...common, kind, amount: quantity } : { ...common, kind, itemId },
      }).unwrap();
      setDraftKey(null);
      setGranted(true);
    } catch {
      // Keep the same request ID for a retry after an ambiguous response.
    }
  };

  return (
    <Card>
      <CardHeader><h2 className="font-semibold">Gifts and rewards</h2></CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? <LoadingState label="Loading economy history" /> : null}
        {error ? <ErrorState title="Economy history unavailable" detail={normalizeApiError(error).message} onRetry={refetch} /> : null}
        {data ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm"><strong>{data.balance.toLocaleString()}</strong> Event Coins</p>
              {can("economy.grant") && user.role === "user" && user.status === "active" ? (
                <Button variant="outline" onClick={() => {
                  reset(); setAmount(""); setItemId(""); setReason(""); setKind("coins");
                  setGranted(false); setDraftKey(crypto.randomUUID());
                }}>Grant reward</Button>
              ) : null}
            </div>
            {granted ? <p role="status" className="text-sm">Reward granted.</p> : null}
            <h3 className="text-sm font-semibold">Latest coin transactions</h3>
            <DataTable rows={data.transactions} columns={[
              { key: "amount", header: "Change", render: (r) => r.amount > 0 ? `+${r.amount}` : r.amount },
              { key: "reason", header: "Reason", render: (r) => r.reason },
              { key: "time", header: "Date", render: (r) => new Date(r.createdAt).toLocaleString() },
            ]} emptyHint="No coin transactions." />
            <h3 className="text-sm font-semibold">Latest gifts</h3>
            <DataTable rows={data.gifts} columns={[
              { key: "gift", header: "Gift", render: (r) => r.giftKey },
              { key: "direction", header: "Direction", render: (r) => r.direction },
              { key: "cost", header: "Coin cost", render: (r) => r.coinCost },
              { key: "points", header: "Appreciation", render: (r) => r.appreciationPoints },
              { key: "date", header: "Date", render: (r) => new Date(r.createdAt).toLocaleString() },
            ]} emptyHint="No gifts." />
            <h3 className="text-sm font-semibold">Latest acquired cosmetics</h3>
            <DataTable rows={data.inventory.map((item) => ({ ...item, id: item.itemId }))} columns={[
              { key: "item", header: "Item", render: (r) => r.itemId },
              { key: "date", header: "Acquired", render: (r) => new Date(r.acquiredAt).toLocaleString() },
            ]} emptyHint="No recorded cosmetic acquisitions." />
          </>
        ) : null}
        {draftKey ? (
          <ActionDialog
            title={`Grant reward to ${user.displayName}`}
            description="This grants coins or a cosmetic to this account and records your reason in the audit log."
            confirmLabel="Grant reward" pending={granting} disabled={!valid}
            error={grantError ? normalizeApiError(grantError).message : null}
            onCancel={() => setDraftKey(null)} onConfirm={confirm}
          >
            <div className="space-y-3 text-sm">
              <label className="block space-y-1">Reward type
                <select className="block w-full rounded-xl border border-input bg-surface p-2" value={kind} disabled={granting} onChange={(event) => setKind(event.target.value as typeof kind)}>
                  <option value="coins">Event Coins</option><option value="item">Cosmetic item</option>
                </select>
              </label>
              {kind === "coins" ? (
                <label className="block space-y-1">Coins (1–1,000)
                  <Input type="number" min={1} max={1000} value={amount} onChange={(event) => setAmount(event.target.value)} disabled={granting} />
                </label>
              ) : (
                <label className="block space-y-1">Cosmetic item
                  <select className="block w-full rounded-xl border border-input bg-surface p-2" value={itemId} onChange={(event) => setItemId(event.target.value)} disabled={granting || !catalog.data}>
                    <option value="">{catalog.isLoading ? "Loading items…" : "Choose an item"}</option>
                    {catalog.data?.items.map((item) => <option key={item.id} value={item.id}>{item.category} · {item.id}</option>)}
                  </select>
                  {catalog.error ? <span role="alert">{normalizeApiError(catalog.error).message}</span> : null}
                </label>
              )}
              <label className="block space-y-1">Audit reason
                <Input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} disabled={granting} />
              </label>
            </div>
          </ActionDialog>
        ) : null}
      </CardContent>
    </Card>
  );
}
