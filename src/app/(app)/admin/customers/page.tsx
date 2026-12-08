import type { Metadata } from "next";
import { Suspense } from "react";
import { formatDate } from "@/components/app/status";
import { adminListCustomers } from "@/lib/services/admin";
import { requireAdmin } from "@/lib/services/session";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <Suspense fallback={<p className="text-ash">Loading…</p>}>
      <Customers searchParams={searchParams} />
    </Suspense>
  );
}

async function Customers({ searchParams }: { searchParams: PageProps<"/admin/customers">["searchParams"] }) {
  const { backend } = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const customers = await adminListCustomers(backend, q);
  return (
    <>
      <div className="flex flex-col justify-between gap-6 border-b border-ink pb-6 md:flex-row md:items-end">
        <h1 className="font-serif text-headline">Customers</h1>
        <form role="search" action="/admin/customers" className="flex w-full max-w-md gap-2">
          <label htmlFor="cq" className="sr-only">Search customers</label>
          <input id="cq" name="q" type="search" defaultValue={q} placeholder="Name, email or company" className="h-10 flex-1 border border-ink/25 bg-paper px-3 text-[0.92rem] outline-none focus:border-ink" />
          <button type="submit" className="h-10 border border-ink bg-ink px-4 text-[0.85rem] text-limestone">Search</button>
        </form>
      </div>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left text-[0.9rem]">
          <thead>
            <tr className="border-b border-ink text-[0.75rem] tracking-[0.08em] text-ash uppercase">
              <th scope="col" className="py-3 pr-4 font-medium">Name</th>
              <th scope="col" className="py-3 pr-4 font-medium">Email</th>
              <th scope="col" className="py-3 pr-4 font-medium">Company</th>
              <th scope="col" className="py-3 pr-4 font-medium">Role</th>
              <th scope="col" className="py-3 pr-4 font-medium">Orders</th>
              <th scope="col" className="py-3 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-b border-ink/10">
                <td className="py-3 pr-4">{c.full_name ?? "—"}</td>
                <td className="py-3 pr-4">{c.email}</td>
                <td className="py-3 pr-4">{c.company ?? "—"}</td>
                <td className="py-3 pr-4">{c.role}</td>
                <td className="py-3 pr-4 tabular-nums">{c.orderCount}</td>
                <td className="py-3 text-ash">{formatDate(c.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!customers.length ? <p className="py-10 text-ash">No customers match.</p> : null}
      </div>
    </>
  );
}
