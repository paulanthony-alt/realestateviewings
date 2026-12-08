import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PayButton } from "@/components/app/pay-button";
import { ApproveForm, MaterialsForm, RevisionForm } from "@/components/app/customer-forms";
import { formatDate, StatusLabel } from "@/components/app/status";
import { formatLabels, formatPrice, type DeliveryFormat } from "@/config/packages";
import { filmStyles, musicPreferences } from "@/config/production";
import { customerMilestones, milestoneIndex, paymentLabels, statusDescriptions, statusLabels } from "@/lib/domain/status";
import { paymentsEnabled } from "@/lib/env";
import { getMyOrder, type DeliverableView } from "@/lib/services/orders";
import { requireUser } from "@/lib/services/session";

export const metadata: Metadata = { title: "Project" };

export default function OrderDetailPage({ params }: PageProps<"/dashboard/orders/[id]">) {
  return (
    <Suspense fallback={<p className="text-ash">Loading project…</p>}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { viewer, backend } = await requireUser(`/dashboard/orders/${id}`);
  const detail = await getMyOrder(backend, viewer, id);
  if (!detail) notFound();
  const { order, property, creative, photos, deliverables, revisions, events } = detail;
  const snap = order.package_snapshot;
  const previews = deliverables.filter((d) => d.kind === "preview");
  const finals = deliverables.filter((d) => d.kind === "final");
  const latestPreview = previews[0];
  const remaining = Math.max(0, order.revisions_allowed - order.revisions_used);
  const style = filmStyles.find((s) => s.id === creative?.style);
  const music = musicPreferences.find((m) => m.id === creative?.music);
  const current = milestoneIndex(order.status);

  return (
    <article>
      <nav aria-label="Breadcrumb" className="text-[0.88rem] text-ash">
        <Link href="/dashboard" className="link-line">
          Projects
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{order.reference}</span>
      </nav>

      <header className="mt-6 grid gap-6 border-b border-ink pb-10 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          <p className="label text-ash">
            {order.reference} · {snap.name}
            {order.is_demo ? " · Sample data" : ""}
          </p>
          <h1 className="mt-3 font-serif text-headline">{property?.title || "Untitled property"}</h1>
          {property?.address ? <p className="mt-2 text-ash">{property.address}</p> : null}
        </div>
        <div className="md:col-span-4 md:text-right">
          <StatusLabel status={order.status} className="text-[1rem]" />
          <p className="mt-2 text-[0.92rem] leading-relaxed text-ash">{statusDescriptions[order.status]}</p>
        </div>
      </header>

      {/* Timeline */}
      {order.status !== "cancelled" ? (
        <section aria-label="Progress" className="border-b border-ink/15 py-10">
          <ol className="grid grid-cols-2 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
            {customerMilestones.map((m, i) => {
              const state = i < current ? "done" : i === current ? "current" : "upcoming";
              return (
                <li key={m.key} className="relative pr-4" aria-current={state === "current" ? "step" : undefined}>
                  <span
                    aria-hidden="true"
                    className={`block h-[2px] ${state === "upcoming" ? "bg-ink/15" : state === "current" ? "bg-bronze" : "bg-ink"}`}
                  />
                  <span className={`mt-3 block text-[0.9rem] ${state === "upcoming" ? "text-ash" : ""}`}>
                    {m.label}
                    <span className="sr-only">
                      {state === "done" ? " (complete)" : state === "current" ? " (current stage)" : " (upcoming)"}
                    </span>
                  </span>
                  {state === "current" && order.status !== m.key ? (
                    <span className="label mt-1 block text-bronze">{statusLabels[order.status]}</span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      <div className="grid gap-14 py-12 lg:grid-cols-12">
        <div className="space-y-16 lg:col-span-8">
          {/* Action-required panels */}
          {order.status === "awaiting_payment" && order.payment_status !== "paid" ? (
            <section aria-labelledby="payment" className="border-l-2 border-bronze pl-6">
              <h2 id="payment" className="font-serif text-title">
                Payment
              </h2>
              <p className="mt-3 max-w-xl leading-relaxed text-ash">
                {formatPrice(order.price_cents, order.currency)} for the {snap.name} package. Production begins once payment is
                confirmed by our payment provider — returning from the checkout page alone doesn&rsquo;t confirm it.
              </p>
              <div className="mt-6">
                {paymentsEnabled() ? (
                  <PayButton orderId={order.id} />
                ) : (
                  <p className="text-[0.92rem]">Online payment isn&rsquo;t switched on yet. The studio will contact you to arrange payment.</p>
                )}
              </div>
            </section>
          ) : null}
          {order.status === "awaiting_materials" ? (
            <section aria-labelledby="materials" className="border-l-2 border-alert pl-6">
              <h2 id="materials" className="font-serif text-title">
                We need a little more from you
              </h2>
              <StudioMessage events={events} to="awaiting_materials" />
              <div className="mt-6">
                <MaterialsForm orderId={order.id} max={snap.photos.max} />
              </div>
            </section>
          ) : null}

          {/* Final deliverables */}
          {finals.length ? (
            <section aria-labelledby="finals">
              <h2 id="finals" className="font-serif text-title">
                Your films
              </h2>
              <p className="mt-2 max-w-xl text-[0.92rem] leading-relaxed text-ash">
                Download links are private and expire after a short time; refresh this page for fresh links. Please keep the
                AI-assisted disclosure with the film wherever it is published.
              </p>
              <ul className="mt-6 space-y-8">
                {finals.map((d) => (
                  <li key={d.id}>
                    <Deliverable d={d} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Preview */}
          {latestPreview && order.status !== "delivered" ? (
            <section aria-labelledby="preview">
              <h2 id="preview" className="font-serif text-title">
                Preview {latestPreview.version > 1 ? `· version ${latestPreview.version}` : ""}
              </h2>
              <div className="mt-6">
                <Deliverable d={latestPreview} preview />
              </div>
              {order.status === "preview_available" ? (
                <div className="mt-10 grid gap-10 border-t border-ink/15 pt-8 md:grid-cols-2">
                  <div>
                    <h3 className="font-medium">Happy with it?</h3>
                    <p className="mt-1 mb-5 text-[0.92rem] text-ash">Check every room against the real property before approving.</p>
                    <ApproveForm orderId={order.id} />
                  </div>
                  <div>
                    <h3 className="font-medium">Something to change?</h3>
                    {remaining > 0 ? (
                      <div className="mt-4">
                        <RevisionForm orderId={order.id} remaining={remaining} />
                      </div>
                    ) : (
                      <p className="mt-1 text-[0.92rem] leading-relaxed text-ash">
                        You&rsquo;ve used the revision rounds included in your package. Accuracy corrections are always
                        free — <Link href="/contact" className="link-line">contact the studio</Link> and quote{" "}
                        {order.reference}.
                      </p>
                    )}
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          {revisions.length ? (
            <section aria-labelledby="revisions">
              <h2 id="revisions" className="label text-ash">
                Revision requests
              </h2>
              <ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">
                {revisions.map((r) => (
                  <li key={r.id} className="py-5">
                    <p className="text-[0.85rem] text-ash">
                      {formatDate(r.created_at, true)} · {r.status.replace("_", " ")}
                    </p>
                    <p className="mt-2 whitespace-pre-line leading-relaxed">{r.message}</p>
                    {r.response ? (
                      <p className="mt-3 border-l-2 border-bronze pl-4 text-[0.92rem] leading-relaxed">
                        <span className="label block text-bronze">Studio</span>
                        {r.response}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="photos">
            <h2 id="photos" className="label text-ash">
              Your photographs · {photos.length}
            </h2>
            {photos.length ? (
              <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {photos.map((p, i) => (
                  <li key={p.id} className="relative aspect-[4/3] overflow-hidden bg-stone">
                    {p.url ? (
                      <Image src={p.url} alt={`Photo ${i + 1}: ${p.fileName}`} fill sizes="160px" className="object-cover" unoptimized />
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-ash">No photographs on file.</p>
            )}
          </section>

          <section aria-labelledby="activity">
            <h2 id="activity" className="label text-ash">
              Activity
            </h2>
            <ol className="mt-4 border-l border-ink/15">
              {[...events].reverse().map((e) => (
                <li key={e.id} className="relative pb-6 pl-6">
                  <span aria-hidden="true" className="absolute top-2 -left-[3px] h-[5px] w-[5px] bg-ink" />
                  <p className="text-[0.82rem] text-ash">{formatDate(e.created_at, true)}</p>
                  <p className="mt-1 leading-relaxed">
                    {e.to_status ? <span className="font-medium">{statusLabels[e.to_status]}. </span> : null}
                    {e.message}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:col-span-4">
          <dl className="space-y-6 border-t border-ink pt-6 text-[0.92rem] lg:sticky lg:top-8">
            <Row term="Package">
              {snap.name} · {formatPrice(order.price_cents, order.currency)}
            </Row>
            <Row term="Payment">{paymentLabels[order.payment_status]}</Row>
            <Row term="Length">{snap.durationLabel}</Row>
            <Row term="Formats">
              {(creative?.formats?.length ? creative.formats : snap.formats).map((f) => formatLabels[f as DeliveryFormat] ?? f).join(", ")}
            </Row>
            <Row term="Style">{style?.name ?? "—"}</Row>
            <Row term="Music">{music?.label ?? "—"}</Row>
            <Row term="Branding">
              {creative?.include_branding
                ? [creative.branding?.agentName, creative.branding?.brokerageName].filter(Boolean).join(" · ") || "Included"
                : "None"}
            </Row>
            <Row term="Revisions">
              {order.revisions_used} of {order.revisions_allowed} used
            </Row>
            <Row term="Submitted">{formatDate(order.submitted_at)}</Row>
            {order.delivered_at ? <Row term="Delivered">{formatDate(order.delivered_at)}</Row> : null}
            {creative?.notes ? <Row term="Your notes">{creative.notes}</Row> : null}
          </dl>
          <p className="mt-8 text-[0.85rem] leading-relaxed text-ash">
            Questions about this project? <Link href="/contact" className="link-line">Contact the studio</Link> and quote{" "}
            {order.reference}.
          </p>
        </aside>
      </div>
    </article>
  );
}

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-4">
      <dt className="text-ash">{term}</dt>
      <dd className="whitespace-pre-line">{children}</dd>
    </div>
  );
}

function StudioMessage({ events, to }: { events: { to_status: string | null; message: string | null }[]; to: string }) {
  const e = [...events].reverse().find((ev) => ev.to_status === to && ev.message);
  if (!e) return null;
  return <p className="mt-3 max-w-xl whitespace-pre-line leading-relaxed">{e.message}</p>;
}

function Deliverable({ d, preview }: { d: DeliverableView; preview?: boolean }) {
  const vertical = d.format === "vertical";
  return (
    <figure>
      <div className={`bg-night ${vertical ? "mx-auto max-w-[22rem]" : ""}`}>
        <video
          controls
          preload="metadata"
          playsInline
          className={`block w-full ${vertical ? "aspect-[9/16]" : d.format === "square" ? "aspect-square" : "aspect-video"}`}
          src={d.streamUrl}
        >
        </video>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-3 text-[0.88rem]">
        <span>
          {formatLabels[d.format as DeliveryFormat] ?? d.format} · v{d.version}
          {d.containsAiMotion ? <span className="text-ash"> · Includes AI-generated motion from still photographs</span> : null}
        </span>
        {!preview ? (
          <a href={d.downloadUrl} className="link-line font-medium" download>
            Download {(d.size / 1024 / 1024).toFixed(1)} MB
          </a>
        ) : (
          <span className="text-ash">Preview — not for publication</span>
        )}
      </figcaption>
    </figure>
  );
}
