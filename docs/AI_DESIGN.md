# AI Design — HiRotoli Admin Console (v1, feature-flagged)

Phase 0: no AI code. This doc records the approved v1 shape so Phase 6 has a contract.

- Scope (AI-1 launch): case summarization over authorized records, policy-section
  lookup, chronological evidence organization, review questions, nonbinding next step
  with uncertainty + citations; overview digest over backend-supplied aggregates;
  scoped Q&A via read-only permission-checked tools. No autonomous bans, deletes,
  role changes or notices. Writes are human-approved proposals only.
- Architecture: `AdminAiModule` in existing NestJS API — controller → orchestrator →
  permission policy → read-only tools (`getCase`, `getCaseTimeline`, `getReportCounts`,
  `getPlatformMetrics`, `getPolicySection`, `getUserModerationSummary` role-gated) →
  versioned prompt registry → provider interface → output validator → citation verifier →
  budget/rate limiter → interaction audit. Hosted LLM via configurable adapter; no model
  name hardcoded; no LangChain/vector DB for v1.
- Limits: validated UUID/date/limit args, bounded redacted tool responses, no SQL/shell/
  fetch/fs/raw-Prisma from model; evidence treated as untrusted data (injection fixtures
  required); AI-off switch; token/request budgets + per-role quotas; timeout/retry/
  circuit breaker with manual fallback.
- Privacy: minimum PII, provider retention/zero-retention review before sensitive data,
  no training on user content by default; log model + prompt-template versions, tools,
  latency, tokens, cost, errors, redacted source IDs — never raw secrets/bodies.
- Evaluation gate: redacted fixtures (harassment, spam, FP, multilingual, conflict,
  empty, injection, underage, policy change, forbidden DM, unsupported metrics).
  Measure citation accuracy, hallucination, leakage, harmful suggestions, latency, cost.
  Flag-gated until owner reviews. UI labels “AI-generated; verify against evidence”
  with sources + timestamp + uncertainty.
