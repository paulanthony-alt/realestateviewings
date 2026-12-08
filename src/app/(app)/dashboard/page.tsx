import Link from "next/link";
import { Suspense } from "react";
import { formatDate, StatusLabel } from "@/components/app/status";
import { ButtonLink } from "@/components/ui/button";
import { statusDescriptions, statusTone } from "@/lib/domain/status";
import { listMyOrders } from "@/lib/services/orders";
import { requireUser } from "@/lib/services/session";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-ash">Loading projects…</p>}>
      <Projects />
    </Suspense>
  );
}

async function Projects() {
  const { viewer, backend } = await requireUser("/dashboard");
  const orders = await listMyOrders(backend, viewer);
  const active = orders.filter((o) => o.status !== "draft" && o.status !== "delivered" && o.status !== "cancelled");
  const drafts = orders.filter((o) => o.status === "draft");
  const past = orders.filter((o) => o.status === "delivered" || o.status === "cancelled");
  const attention = orders.filter((o) => statusTone[o.status] === "attention");

  return (
    <>
      <div className="flex flex-col justify-between gap-6 border-b border-ink pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="label text-ash">{viewer.name ? `Signed in as ${viewer.name}` : "Your account"}</p>
          <h1 className="mt-3 font-serif text-headline">Your projects</h1>
        </div>
        <ButtonLink href="/order" arrow>
          New order
        </ButtonLink>
      </div>

      {orders.length === 0 ? (
        <section className="grid gap-10 py-16 md:grid-cols-12">
          <div className="md:col-span-6">
            <h2 className="font-serif text-title">No projects yet.</h2>
            <p className="mt-4 max-w-md leading-relaxed text-ash">
              When you order a film, it appears here with its live production status, private previews and your final
              downloads.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/order" size="lg" arrow>
                Start your first order
              </ButtonLink>
              <ButtonLink href="/process" variant="secondary" size="lg">
                How it works
              </ButtonLink>
            </div>
          </div>
          <ol className="space-y-5 md:col-span-5 md:col-start-8">
            {["Choose a package and describe the property.", "Upload your listing photographs.", "Pick a style, review and submit."].map(
              (s, i) => (
                <li key={s} className="flex gap-4 border-t border-ink/15 pt-5">
                  <span className="font-serif text-[1.5rem] leading-none text-bronze">{i + 1}</span>
                  <span className="leading-relaxed">{s}</span>
                </li>
              ),
            )}
          </ol>
        </section>
      ) : null}

      {attention.length ? (
        <section aria-labelledby="attention" className="mt-10 border-l-2 border-alert pl-5">
          <h2 id="attention" className="font-medium">
            Needs your attention
          </h2>
          <ul className="mt-2 space-y-1">
            {attention.map((o) => (
              <li key={o.id}>
                <Link href={`/dashboard/orders/${o.id}`} className="link-line">
                  {o.title} — {statusDescriptions[o.status]}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <OrderTable title="In progress" orders={active} />
      <OrderTable title="Drafts" orders={drafts} draft />
      <OrderTable title="Completed" orders={past} />
    </>
  );
}

function OrderTable({ title, orders, draft }: { title: string; orders: Awaited<ReturnType<typeof listMyOrders>>; draft?: boolean }) {
  if (!orders.length) return null;
  return (
    <section aria-label={title} className="mt-14">
      <h2 className="label text-ash">{title}</h2>
      <ul className="mt-4 border-t border-ink/15">
        {orders.map((o) => (
          <li key={o.id} className="border-b border-ink/15">
            <Link
              href={draft ? "/order" : `/dashboard/orders/${o.id}`}
              className="grid gap-2 py-5 transition-colors hover:bg-paper sm:grid-cols-12 sm:items-center sm:gap-6 sm:px-2"
            >
              <span className="sm:col-span-5">
                <span className="block font-serif text-[1.35rem] leading-tight">{o.title}</span>
                <span className="label mt-1 block text-ash">
                  {o.reference} · {o.packageName}
                  {o.isDemo ? " · Sample data" : ""}
                </span>
              </span>
              <span className="sm:col-span-3">
                <StatusLabel status={o.status} />
              </span>
              <span className="text-[0.88rem] text-ash sm:col-span-3">Updated {formatDate(o.updatedAt)}</span>
              <span aria-hidden="true" className="hidden text-right sm:col-span-1 sm:block">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {draft ? (
        <p className="mt-3 text-[0.88rem] text-ash">Drafts continue in the order flow on the device where you started them.</p>
      ) : null}
    </section>
  );
}
