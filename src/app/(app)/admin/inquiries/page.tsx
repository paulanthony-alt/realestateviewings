import type { Metadata } from "next";
import { Suspense } from "react";
import { formatDate } from "@/components/app/status";
import { adminListInquiries } from "@/lib/services/admin";
import { requireAdmin } from "@/lib/services/session";

export const metadata: Metadata = { title: "Inquiries" };

export default function InquiriesPage() {
  return (
    <Suspense fallback={<p className="text-ash">Loading…</p>}>
      <Inquiries />
    </Suspense>
  );
}

async function Inquiries() {
  const { backend } = await requireAdmin();
  const items = await adminListInquiries(backend);
  return (
    <>
      <div className="border-b border-ink pb-6">
        <h1 className="font-serif text-headline">Inquiries</h1>
        <p className="mt-2 text-[0.92rem] text-ash">Messages from the contact form. Reply from your own mailbox.</p>
      </div>
      {items.length ? (
        <ul className="divide-y divide-ink/10">
          {items.map((i) => (
            <li key={i.id} className="grid gap-3 py-6 md:grid-cols-12">
              <div className="md:col-span-4">
                <p className="font-medium">{i.name}</p>
                <p className="text-[0.88rem] text-ash">{i.email}</p>
                {i.company ? <p className="text-[0.88rem] text-ash">{i.company}</p> : null}
                <p className="mt-1 text-[0.8rem] text-ash">
                  {formatDate(i.created_at, true)}
                  {i.topic ? ` · ${i.topic}` : ""}
                </p>
              </div>
              <p className="whitespace-pre-line leading-relaxed md:col-span-8">{i.message}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-10 text-ash">No inquiries yet.</p>
      )}
    </>
  );
}
