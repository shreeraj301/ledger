import { Link } from "@tanstack/react-router";
import { formatDay, inr } from "@/lib/ledger/format";
import { useProjectData } from "@/lib/ledger/use-project";
import { StatusMark, cx } from "./primitives";
import { StudioShell } from "./shell";

export function BillingPage() {
  const { project, phases, requests, invoices: projectInvoices } = useProjectData();
  const invoices = projectInvoices.slice().sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));

  if (!project) return null;

  const total = (status: string) => invoices.filter((inv) => inv.status === status).reduce((sum, inv) => sum + inv.amount, 0);
  const totals = [
    { label: "Due now", value: total("due") },
    { label: "Waiting on agreement", value: total("draft") },
    { label: "Paid", value: total("paid") },
  ];

  return (
    <StudioShell
      title="Billing"
      lede={
        invoices.length === 0
          ? "Nothing billed yet. Each invoice here will point to the decision it comes from."
          : "Every amount points to the decision it comes from: agreed, or still waiting on the client."
      }
    >
      {invoices.length > 0 ? (
        <>
          {/* The ledger at a glance, before the line items. */}
          <dl className="grid grid-cols-1 divide-y divide-hairline border-y border-hairline sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {totals.map((item) => (
              <div key={item.label} className="py-4 sm:px-5 sm:first:pl-0">
                <dt className="text-sm text-muted">{item.label}</dt>
                <dd className="mt-1 font-display text-title font-medium tabular-nums text-ink">{inr(item.value)}</dd>
              </div>
            ))}
          </dl>

          <ul className="mt-10">
            {invoices.map((invoice) => {
              const phase = phases.find((p) => p.id === invoice.phaseId);
              const support = invoice.approvalIds
                .map((id) => requests.find((r) => r.id === id))
                .filter((r) => r !== undefined);
              return (
                <li key={invoice.id} className="border-t border-hairline py-6 first:border-t-0 first:pt-0">
                  <div className="grid gap-x-6 gap-y-1 sm:grid-cols-[1fr_auto] sm:items-baseline">
                    <h2 className="font-display text-xl font-medium">{invoice.title}</h2>
                    <p
                      className={cx(
                        "font-display text-xl font-medium tabular-nums sm:text-right",
                        invoice.status === "paid" ? "text-muted" : "text-ink",
                      )}
                    >
                      {inr(invoice.amount)}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                      <span>{invoice.number}</span>
                      <span aria-hidden>·</span>
                      <span>
                        {phase?.name} · {formatDay(invoice.issuedAt)}
                      </span>
                    </p>
                    <div className="sm:text-right">
                      <StatusMark status={invoice.status} />
                    </div>
                  </div>
                  <p className="mt-3 max-w-2xl text-base text-body">{invoice.why}</p>
                  {support.length > 0 ? (
                    <ul className="mt-4 flex flex-wrap gap-2" aria-label={`Decisions behind ${invoice.number}`}>
                      {support.map((req) => (
                        <li key={req.id}>
                          <Link
                            to="/approve/$requestId"
                            params={{ requestId: req.id }}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline px-4 text-sm text-ink hover:bg-surface"
                          >
                            <span>{req.title}</span>
                            <StatusMark status={req.status} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </StudioShell>
  );
}
