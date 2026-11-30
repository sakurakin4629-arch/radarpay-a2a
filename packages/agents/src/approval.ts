/**
 * Human-in-the-loop approval gate (Day 3).
 *
 * Payments above the auto-approve limit never proceed on the agent's own
 * say-so: the buyer writes a pending approval request to
 * `data/approvals.json` and blocks until a human approves or rejects it
 * with the CLI (`npm run approve -- list|approve|reject`).
 *
 * The gate is file-backed so the human side needs no running server —
 * the same file is what the dashboard renders as the approval queue.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Address } from "../../shared/src/index.js";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface PendingApproval {
  id: string;
  dealId: string;
  cartMandateId: string;
  payer: Address;
  payTo: Address;
  amountRaw: string;
  tokenSymbol: string;
  reason: string;
  status: ApprovalStatus;
  requestedAt: string;
  decidedAt?: string;
}

export function approvalsFilePath(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  // packages/agents/src -> repo root / data
  return join(here, "..", "..", "..", "data", "approvals.json");
}

export function readApprovals(path = approvalsFilePath()): PendingApproval[] {
  if (!existsSync(path)) return [];
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
    return Array.isArray(parsed) ? (parsed as PendingApproval[]) : [];
  } catch {
    return [];
  }
}

export function writeApprovals(list: PendingApproval[], path = approvalsFilePath()): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(list, null, 2) + "\n", "utf8");
}

export function createApprovalRequest(
  req: Omit<PendingApproval, "id" | "status" | "requestedAt">,
  path = approvalsFilePath(),
): PendingApproval {
  const entry: PendingApproval = {
    ...req,
    id: `appr-${crypto.randomUUID().slice(0, 8)}`,
    status: "pending",
    requestedAt: new Date().toISOString(),
  };
  const list = readApprovals(path);
  list.push(entry);
  writeApprovals(list, path);
  return entry;
}

export function decideApproval(
  id: string,
  decision: "approved" | "rejected",
  path = approvalsFilePath(),
): PendingApproval | undefined {
  const list = readApprovals(path);
  const entry = list.find((a) => a.id === id);
  if (!entry || entry.status !== "pending") return undefined;
  entry.status = decision;
  entry.decidedAt = new Date().toISOString();
  writeApprovals(list, path);
  return entry;
}

/**
 * Approval gate the buyer agent awaits. Resolves "approved" / "rejected"
 * once a human decides; throws on timeout so a payment can never hang
 * forever waiting for a click that never comes.
 */
export async function waitForApproval(
  entry: PendingApproval,
  opts: { pollMs?: number; timeoutMs?: number; path?: string } = {},
): Promise<"approved" | "rejected"> {
  const pollMs = opts.pollMs ?? 500;
  const timeoutMs = opts.timeoutMs ?? 120_000;
  const path = opts.path ?? approvalsFilePath();
  const started = Date.now();
  for (;;) {
    const current = readApprovals(path).find((a) => a.id === entry.id);
    if (current && current.status !== "pending") return current.status;
    if (Date.now() - started > timeoutMs) {
      throw new Error(
        `approval ${entry.id} timed out after ${timeoutMs}ms — payment aborted, no signature produced`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
}
