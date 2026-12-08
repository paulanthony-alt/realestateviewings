import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  DeliverableUploader,
  JobForm,
  NoteForm,
  PlanEditor,
  PublishForm,
  QaForm,
  RevisionResponseForm,
  StatusForm,
} from "@/components/admin/admin-forms";
import { formatDate, StatusLabel } from "@/components/app/status";
import { formatLabels, formatPrice, type DeliveryFormat } from "@/config/packages";
import { filmStyles, musicPreferences } from "@/config/production";
import { QA_ITEMS, qaComplete } from "@/lib/domain/qa";
import { adminTransitions, paymentLabels, statusDescriptions, statusLabels } from "@/lib/domain/status";
import { adminGetOrder } from "@/lib/services/admin";
import { requireAdmin } from "@/lib/services/session";

export const metadata: Metadata = { title: "Order" };

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<p className="text-ash">Loading order…</p>}>
      <AdminOrder params={params} />
    </Suspense>
  );
}

function Panel({ id, title, children, aside }: { id: string; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-ink pt-5">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="font-serif text-[1.6rem] leading-tight">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { backend } = await requireAdmin();
  const d = await adminGetOrder(backend, id);
  if (!d) notFound();
  const { order, customer, property, creative, photos, logos, deliverables, deliverableRows, revisions, events, notes, plan, jobs, qa } = d;
  const snap = order.package_snapshot;
  const style = filmStyles.find((s) => s.id === creative?.style);
  const music = musicPreferences.find((m) => m.id === creative?.music);
  const photoOptions = photos.map((p, i) => ({ id: p.id, label: `${String(i + 1).padStart(2, "0")} · ${p.fileName}`, url: p.url }));
  const photoLabel = (assetId: string | null) => photoOptions.find((p) => p.id === assetId)?.label ?? "—";
  const qaChecked = QA_ITEMS.filter((i) => qa?.items?.[i.key]?.checked).map((i) => i.key);
  const totalCost = jobs.reduce((t, j) => t + (j.cost_cents ?? 0), 0);
  const pending = deliverableRows.filter((r) => r.status === "pending");

  return (
    <article>
      <nav aria-label="Breadcrumb" className="text-[0.88rem] text-ash">
        <Link href="/admin" className="link-line">
          Orders
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="font-mono">{order.reference}</span>
      </nav>

      <header className="mt-5 grid gap-6 pb-8 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          <p className="label text-ash">
            <span className="font-mono">{order.reference}</span> · {snap.name} · {formatPrice(order.price_cents, order.currency)}
            {order.is_demo ? " · Demonstration data" : ""}
          </p>
          <h1 className="mt-2 font-serif text-headline">{property?.title || property?.address || "Untitled property"}</h1>
          <p className="mt-2 text-[0.92rem] text-ash">
            {customer?.full_name ?? "—"} · {customer?.email}
            {customer?.company ? ` · ${customer.company}` : ""}
            {customer?.phone ? ` · ${customer.phone}` : ""}
          </p>
        </div>
        <div className="md:col-span-4 md:text-right">
          <StatusLabel status={order.status} className="text-[1rem]" />
          <p className="mt-1 text-[0.85rem] text-ash">{statusDescriptions[order.status]}</p>
          <p className="mt-1 text-[0.85rem] text-ash">Payment: {paymentLabels[order.payment_status]}</p>
        </div>
      </header>

      <div className="grid gap-12 lg:grid-cols-12">
        <div className="space-y-14 lg:col-span-8">
          <Panel
            id="photos"
            title={`Source photographs · ${photos.length}`}
            aside={<span className="text-[0.82rem] text-ash">Links expire in 30 minutes — reload for fresh ones.</span>}
          >
            {photos.length ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {photos.map((p, i) => (
                  <li key={p.id}>
                    <a href={p.url} target="_blank" rel="noreferrer" className="relative block aspect-[4/3] overflow-hidden bg-stone">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={`Photo ${i + 1}: ${p.fileName}`} className="h-full w-full object-cover" loading="lazy" />
                    </a>
                    <div className="mt-1 flex items-baseline justify-between gap-2 text-[0.78rem]">
                      <span className="truncate text-ash" title={p.fileName}>
                        {String(i + 1).padStart(2, "0")} · {p.fileName}
                      </span>
                      <a href={p.downloadUrl} className="link-line shrink-0" download>
                        Download
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ash">No photographs uploaded.</p>
            )}
            {logos.length ? (
              <p className="mt-4 text-[0.88rem]">
                Logo:{" "}
                <a href={logos[0].downloadUrl} className="link-line" download>
                  {logos[0].fileName}
                </a>
              </p>
            ) : null}
          </Panel>

          <Panel id="brief" title="Brief">
            <dl className="grid gap-x-8 gap-y-4 text-[0.92rem] sm:grid-cols-2">
              <Def term="Address">{property?.address}</Def>
              <Def term="Type">{property?.property_type}</Def>
              <Def term="Price">{property?.listing_price_cents != null ? formatPrice(property.listing_price_cents) : null}</Def>
              <Def term="Beds / baths / sq ft">
                {[property?.bedrooms, property?.bathrooms, property?.square_feet?.toLocaleString("en-US")].map((v) => v ?? "—").join(" / ")}
              </Def>
              <Def term="Style">{style?.name}</Def>
              <Def term="Music">{music?.label}</Def>
              <Def term="Formats">
                {(creative?.formats ?? []).map((f) => formatLabels[f as DeliveryFormat] ?? f).join(", ")}
              </Def>
              <Def term="Branding">
                {creative?.include_branding
                  ? [creative.branding?.agentName, creative.branding?.brokerageName, creative.branding?.contactLine, creative.branding?.primaryColor]
                      .filter(Boolean)
                      .join(" · ") || "Requested"
                  : "None"}
              </Def>
              <Def term="Listing URL" wide>
                {property?.listing_url ? (
                  <span className="break-all">{property.listing_url} <span className="text-ash">(reference only — not fetched)</span></span>
                ) : null}
              </Def>
              <Def term="Highlights" wide>{property?.highlights}</Def>
              <Def term="Instructions" wide>{property?.instructions}</Def>
              <Def term="Creative notes" wide>{creative?.notes}</Def>
              <Def term="Acknowledgements" wide>
                Rights {formatDate(order.rights_confirmed_at, true)} · AI disclosure {formatDate(order.ai_disclosure_ack_at, true)} · Accuracy review{" "}
                {formatDate(order.accuracy_review_ack_at, true)} · Portfolio use {order.portfolio_consent ? "permitted" : "not permitted"}
              </Def>
            </dl>
          </Panel>

          <Panel id="plan" title="Production plan">
            <PlanEditor
              orderId={order.id}
              photos={photoOptions}
              initial={{
                scenes: plan?.scenes ?? [],
                editingNotes: plan?.editing_notes ?? "",
                musicTrack: plan?.music_track ?? "",
                musicSource: plan?.music_source ?? "",
                musicLicenceRef: plan?.music_licence_ref ?? "",
              }}
            />
          </Panel>

          <Panel
            id="jobs"
            title="Generation attempts"
            aside={
              <span className="text-[0.82rem] text-ash">
                {jobs.length} recorded · {formatPrice(totalCost)} spend
              </span>
            }
          >
            <p className="mb-5 max-w-2xl text-[0.88rem] leading-relaxed text-ash">
              Generation is run manually in the provider&rsquo;s own tools and logged here. No video API is called from this
              application. Keep instructions to camera motion — never add, remove or alter property features.
            </p>
            {jobs.length ? (
              <div className="mb-8 overflow-x-auto">
                <table className="w-full min-w-[40rem] text-left text-[0.85rem]">
                  <thead>
                    <tr className="border-b border-ink/30 text-[0.72rem] tracking-[0.08em] text-ash uppercase">
                      <th scope="col" className="py-2 pr-3 font-medium">#</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Scene / photo</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Motion</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Result</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Cost</th>
                      <th scope="col" className="py-2 font-medium">When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.map((j) => (
                      <tr key={j.id} className="border-b border-ink/10 align-top">
                        <td className="py-2 pr-3 tabular-nums">{j.attempt}</td>
                        <td className="py-2 pr-3">
                          {j.scene_index != null ? `Scene ${j.scene_index + 1} · ` : ""}
                          {photoLabel(j.source_asset_id)}
                          {j.instructions ? <span className="block text-ash">{j.instructions}</span> : null}
                          {j.error ? <span className="block text-alert">{j.error}</span> : null}
                        </td>
                        <td className="py-2 pr-3">{j.camera_motion ?? "—"}</td>
                        <td className="py-2 pr-3">{j.status}</td>
                        <td className="py-2 pr-3 tabular-nums">{j.cost_cents != null ? formatPrice(j.cost_cents) : "—"}</td>
                        <td className="py-2 text-ash">{formatDate(j.created_at, true)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            <details className="border border-ink/15 p-4">
              <summary className="cursor-pointer text-[0.92rem] font-medium">Record an attempt</summary>
              <div className="mt-5">
                <JobForm orderId={order.id} photos={photoOptions} sceneCount={plan?.scenes.length ?? 0} />
              </div>
            </details>
          </Panel>

          <Panel id="deliverables" title="Previews and final files">
            {deliverables.length ? (
              <ul className="mb-8 divide-y divide-ink/10 border-y border-ink/10">
                {deliverables.map((v) => (
                  <li key={v.id} className="grid gap-4 py-4 sm:grid-cols-[12rem_1fr_auto] sm:items-start">
                    <video src={v.streamUrl} controls preload="metadata" className="aspect-video w-full bg-night" />
                    <div className="text-[0.88rem]">
                      <p className="font-medium">
                        {v.kind === "preview" ? "Preview" : "Final"} · {formatLabels[v.format as DeliveryFormat] ?? v.format} · v{v.version}
                      </p>
                      <p className="text-ash">
                        {v.fileName} · {(v.size / 1024 / 1024).toFixed(1)} MB
                        {v.containsAiMotion ? " · AI motion disclosed" : ""}
                      </p>
                      <p className={v.publishedAt ? "text-olive" : "text-ash"}>
                        {v.publishedAt ? `Visible to customer since ${formatDate(v.publishedAt, true)}` : "Not visible to customer"}
                      </p>
                    </div>
                    <PublishForm orderId={order.id} deliverableId={v.id} published={!!v.publishedAt} />
                  </li>
                ))}
              </ul>
            ) : null}
            {pending.length ? (
              <p className="mb-6 text-[0.85rem] text-ash">
                {pending.length} upload{pending.length === 1 ? "" : "s"} started but not completed.
              </p>
            ) : null}
            <details className="border border-ink/15 p-4" open>
              <summary className="cursor-pointer text-[0.92rem] font-medium">Upload a preview or final file</summary>
              <div className="mt-5">
                <DeliverableUploader orderId={order.id} />
              </div>
            </details>
          </Panel>

          {revisions.length ? (
            <Panel
              id="revisions"
              title="Revision requests"
              aside={
                <span className="text-[0.82rem] text-ash">
                  {order.revisions_used} of {order.revisions_allowed} rounds used
                </span>
              }
            >
              <ul className="divide-y divide-ink/10 border-y border-ink/10">
                {revisions.map((r) => (
                  <li key={r.id} className="py-5">
                    <p className="text-[0.82rem] text-ash">
                      {formatDate(r.created_at, true)} · {r.status.replace("_", " ")}
                      {r.counts_against_allowance ? "" : " · not counted"}
                    </p>
                    <p className="mt-2 whitespace-pre-line leading-relaxed">{r.message}</p>
                    {r.response ? (
                      <p className="mt-3 border-l-2 border-bronze pl-4 text-[0.9rem]">{r.response}</p>
                    ) : (
                      <RevisionResponseForm orderId={order.id} revisionId={r.id} />
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>

        <aside className="space-y-14 lg:col-span-4">
          <Panel id="status" title="Status">
            <StatusForm orderId={order.id} current={order.status} options={adminTransitions[order.status]} />
            <p className="mt-4 text-[0.8rem] leading-relaxed text-ash">
              Preview available requires an approved QA checklist and a published preview. Delivered requires a published final
              file.
            </p>
          </Panel>

          <Panel
            id="qa"
            title="Quality review"
            aside={
              <span className={`text-[0.82rem] ${qa?.approved_at ? "text-olive" : "text-ash"}`}>
                {qaChecked.length}/{QA_ITEMS.length}
              </span>
            }
          >
            <QaForm
              orderId={order.id}
              checked={qaChecked}
              notes={qa?.notes ?? ""}
              approvedLabel={
                qa?.approved_at && qaComplete(qa.items)
                  ? `Approved by ${d.actorName(qa.approved_by)} · ${formatDate(qa.approved_at, true)}`
                  : null
              }
            />
          </Panel>

          <Panel id="notes" title="Internal notes">
            <NoteForm orderId={order.id} />
            {notes.length ? (
              <ul className="mt-6 space-y-4">
                {notes.map((n) => (
                  <li key={n.id} className="border-l-2 border-taupe pl-4 text-[0.9rem]">
                    <p className="whitespace-pre-line leading-relaxed">{n.body}</p>
                    <p className="mt-1 text-[0.78rem] text-ash">
                      {d.actorName(n.author_id)} · {formatDate(n.created_at, true)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
          </Panel>

          <Panel id="history" title="History">
            <ol className="space-y-3 text-[0.85rem]">
              {events.map((e) => (
                <li key={e.id}>
                  <p>
                    <span className="font-medium">{e.type.replaceAll("_", " ")}</span>
                    {e.from_status && e.to_status ? ` · ${statusLabels[e.from_status]} → ${statusLabels[e.to_status]}` : ""}
                    {e.visibility === "internal" ? <span className="text-ash"> · internal</span> : null}
                  </p>
                  {e.message ? <p className="text-ash">{e.message}</p> : null}
                  <p className="text-[0.75rem] text-ash">
                    {d.actorName(e.actor_id)} · {formatDate(e.created_at, true)}
                  </p>
                </li>
              ))}
            </ol>
          </Panel>
        </aside>
      </div>
    </article>
  );
}

function Def({ term, children, wide }: { term: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <dt className="text-[0.78rem] tracking-[0.06em] text-ash uppercase">{term}</dt>
      <dd className="mt-1 whitespace-pre-line">{children || <span className="text-ash">—</span>}</dd>
    </div>
  );
}
