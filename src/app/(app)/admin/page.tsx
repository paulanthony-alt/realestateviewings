import Link from "next/link";
import { Suspense } from "react";
import { formatDate, StatusLabel } from "@/components/app/status";
import { ORDER_STATUSES, statusLabels, isOrderStatus } from "@/lib/domain/status";
import { adminListOrders, adminStatusCounts } from "@/lib/services/admin";
import { requireAdmin } from "@/lib/services/session";

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="text-ash">Loading orders…</p>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { backend } = await requireAdmin();
  const sp = await searchParams;
  const status = typeof sp.status === "string" && isOrderStatus(sp.status) ? sp.status : undefined;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const [orders, counts] = await Promise.all([adminListOrders(backend, { status, q }), adminStatusCounts(backend)]);
  const filterHref = (s?: string) => {
    const p = new URLSearchParams();
    if (s) p.set("status", s);
    if (q) p.set("q", q);
    const str = p.toString();
    return str ? `/admin?${str}` : "/admin";
  };

  return (
    <>
      <div className="flex flex-col justify-between gap-6 border-b border-ink pb-6 md:flex-row md:items-end">
        <h1 className="font-serif text-headline">Orders</h1>
        <form role="search" action="/admin" className="flex w-full max-w-md gap-2">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <label htmlFor="q" className="sr-only">
            Search orders
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Reference, property or customer"
            className="h-10 flex-1 border border-ink/25 bg-paper px-3 text-[0.92rem] outline-none focus:border-ink"
          />
          <button type="submit" className="h-10 border border-ink bg-ink px-4 text-[0.85rem] text-limestone">
            Search
          </button>
        </form>
      </div>

      <nav aria-label="Filter by status" className="mt-6 -mx-1 overflow-x-auto">
        <ul className="flex min-w-max gap-1 text-[0.82rem]">
          <li>
            <Link
              href={filterHref()}
              aria-current={!status ? "page" : undefined}
              className={`block px-3 py-1.5 ${!status ? "bg-ink text-limestone" : "hover:bg-stone"}`}
            >
              All active
            </Link>
          </li>
          {ORDER_STATUSES.map((s) => (
            <li key={s}>
              <Link
                href={filterHref(s)}
                aria-current={status === s ? "page" : undefined}
                className={`block px-3 py-1.5 ${status === s ? "bg-ink text-limestone" : "hover:bg-stone"} ${counts[s] ? "" : "text-ash"}`}
              >
                {statusLabels[s]} <span className="tabular-nums opacity-70">{counts[s]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[52rem] border-collapse text-left text-[0.9rem]">
          <caption className="sr-only">
            {orders.length} order{orders.length === 1 ? "" : "s"}
            {status ? ` with status ${statusLabels[status]}` : ""}
          </caption>
          <thead>
            <tr className="border-b border-ink text-[0.75rem] tracking-[0.08em] text-ash uppercase">
              <th scope="col" className="py-3 pr-4 font-medium">Reference</th>
              <th scope="col" className="py-3 pr-4 font-medium">Property</th>
              <th scope="col" className="py-3 pr-4 font-medium">Customer</th>
              <th scope="col" className="py-3 pr-4 font-medium">Package</th>
              <th scope="col" className="py-3 pr-4 font-medium">Photos</th>
              <th scope="col" className="py-3 pr-4 font-medium">Status</th>
              <th scope="col" className="py-3 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-ink/10 hover:bg-paper">
                <td className="py-3 pr-4 font-mono text-[0.82rem]">
                  <Link href={`/admin/orders/${o.id}`} className="link-line">
                    {o.reference}
                  </Link>
                  {o.isDemo ? <span className="ml-2 text-[0.7rem] text-ash uppercase">Demo</span> : null}
                </td>
                <td className="py-3 pr-4">{o.title}</td>
                <td className="py-3 pr-4">
                  <span className="block">{o.customerName ?? "—"}</span>
                  <span className="block text-[0.8rem] text-ash">{o.customerEmail}</span>
                </td>
                <td className="py-3 pr-4">{o.packageName}</td>
                <td className="py-3 pr-4 tabular-nums">{o.photoCount}</td>
                <td className="py-3 pr-4">
                  <StatusLabel status={o.status} />
                </td>
                <td className="py-3 text-ash">{formatDate(o.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length ? <p className="py-10 text-ash">No orders match.</p> : null}
      </div>
    </>
  );
}
