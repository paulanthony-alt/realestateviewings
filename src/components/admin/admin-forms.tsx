"use client";

import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/actions/auth";
import {
  addNoteAction,
  changeStatusAction,
  confirmDeliverableAction,
  publishDeliverableAction,
  recordJobAction,
  requestDeliverableUploadAction,
  respondRevisionAction,
  saveQaAction,
  savePlanAction,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Field, FormStatus, Select, TextArea, TextInput } from "@/components/ui/form";
import { CAMERA_MOVES, QA_ITEMS } from "@/lib/domain/qa";
import type { SceneRow } from "@/lib/backend/types";
import { statusLabels, type OrderStatus } from "@/lib/domain/status";

type Action = (s: FormState, f: FormData) => Promise<FormState>;

/** Small wrapper so each admin panel gets pending + result feedback. */
function useAdminForm(action: Action) {
  return useActionState<FormState, FormData>(action, {});
}

export function StatusForm({ orderId, current, options }: { orderId: string; current: OrderStatus; options: OrderStatus[] }) {
  const [state, action, pending] = useAdminForm(changeStatusAction);
  const [to, setTo] = useState<string>(options[0] ?? "");
  if (!options.length) return <p className="text-[0.9rem] text-fog">No further transitions from {statusLabels[current]}.</p>;
  return (
    <form action={action} className="space-y-4" key={current}>
      <input type="hidden" name="orderId" value={orderId} />
      <Field id="status-to" label="Move to">
        <Select id="status-to" name="to" value={to} onChange={(e) => setTo(e.target.value)}>
          {options.map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        id="status-message"
        label="Message to customer"
        hint={to === "awaiting_materials" ? "Required — explain exactly what's needed." : "Optional. Shown on the customer's timeline."}
      >
        <TextArea id="status-message" name="message" rows={3} aria-describedby="status-message-hint" />
      </Field>
      <FormStatus error={state.error} message={state.ok ? state.message : undefined} />
      <Button type="submit" pending={pending}>
        Update status
      </Button>
    </form>
  );
}

export function NoteForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useAdminForm(addNoteAction);
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      action={async (fd) => {
        await action(fd);
        ref.current?.reset();
      }}
      className="space-y-3"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <Field id="note-body" label="Internal note" hint="Never shown to the customer.">
        <TextArea id="note-body" name="body" rows={3} aria-describedby="note-body-hint" />
      </Field>
      <FormStatus error={state.error} />
      <Button type="submit" variant="secondary" size="sm" pending={pending}>
        Add note
      </Button>
    </form>
  );
}

export function QaForm({
  orderId,
  checked,
  notes,
  approvedLabel,
}: {
  orderId: string;
  checked: string[];
  notes: string;
  approvedLabel: string | null;
}) {
  const [state, action, pending] = useAdminForm(saveQaAction);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="orderId" value={orderId} />
      <fieldset>
        <legend className="sr-only">Quality checklist</legend>
        <ul className="divide-y divide-ink/10 border-y border-ink/10">
          {QA_ITEMS.map((i) => (
            <li key={i.key}>
              <label className="flex cursor-pointer items-start gap-3 py-3">
                <input
                  type="checkbox"
                  name="item"
                  value={i.key}
                  defaultChecked={checked.includes(i.key)}
                  className="mt-1 h-4 w-4 accent-[var(--color-ink)]"
                />
                <span>
                  <span className="block text-[0.95rem]">{i.label}</span>
                  <span className="block text-[0.85rem] text-ash">{i.hint}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <Field id="qa-notes" label="QA notes" optional>
        <TextArea id="qa-notes" name="notes" rows={2} defaultValue={notes} />
      </Field>
      {approvedLabel ? <p className="text-[0.88rem] text-olive">{approvedLabel}</p> : null}
      <FormStatus error={state.error} message={state.ok ? state.message : undefined} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="intent" value="save" variant="secondary" size="sm" pending={pending}>
          Save checklist
        </Button>
        <Button type="submit" name="intent" value="approve" size="sm" pending={pending}>
          Approve QA
        </Button>
      </div>
    </form>
  );
}

export function JobForm({
  orderId,
  photos,
  sceneCount,
}: {
  orderId: string;
  photos: { id: string; label: string }[];
  sceneCount: number;
}) {
  const [state, action, pending] = useAdminForm(recordJobAction);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="job-asset" label="Source photo">
          <Select id="job-asset" name="sourceAssetId" defaultValue="">
            <option value="">—</option>
            {photos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="job-scene" label="Scene">
          <Select id="job-scene" name="sceneIndex" defaultValue="">
            <option value="">—</option>
            {Array.from({ length: sceneCount }, (_, i) => (
              <option key={i} value={i}>
                Scene {i + 1}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="job-motion" label="Camera motion">
          <Select id="job-motion" name="cameraMotion" defaultValue={CAMERA_MOVES[0]}>
            {CAMERA_MOVES.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </Field>
        <Field id="job-status" label="Result">
          <Select id="job-status" name="status" defaultValue="planned">
            {["planned", "approved", "submitted", "succeeded", "failed", "discarded"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field id="job-cost" label="Cost (USD)" optional>
          <TextInput id="job-cost" name="costDollars" inputMode="decimal" />
        </Field>
        <Field id="job-ext" label="Provider job reference" optional>
          <TextInput id="job-ext" name="externalJobId" />
        </Field>
      </div>
      <Field id="job-instr" label="Instructions" hint="Motion only — never add, remove or alter features.">
        <TextArea id="job-instr" name="instructions" rows={2} aria-describedby="job-instr-hint" />
      </Field>
      <Field id="job-error" label="Failure notes" optional>
        <TextInput id="job-error" name="error" />
      </Field>
      <FormStatus error={state.error} message={state.ok ? state.message : undefined} />
      <Button type="submit" size="sm" pending={pending}>
        Record attempt
      </Button>
    </form>
  );
}

export function PlanEditor({
  orderId,
  photos,
  initial,
}: {
  orderId: string;
  photos: { id: string; label: string; url: string | null }[];
  initial: { scenes: SceneRow[]; editingNotes: string; musicTrack: string; musicSource: string; musicLicenceRef: string };
}) {
  const [scenes, setScenes] = useState<SceneRow[]>(initial.scenes);
  const [meta, setMeta] = useState({
    editingNotes: initial.editingNotes,
    musicTrack: initial.musicTrack,
    musicSource: initial.musicSource,
    musicLicenceRef: initial.musicLicenceRef,
  });
  const [status, setStatus] = useState<{ error?: string; message?: string }>({});
  const [pending, setPending] = useState(false);

  const update = (i: number, patch: Partial<SceneRow>) => setScenes((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) =>
    setScenes((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const c = [...s];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const total = scenes.reduce((t, s) => t + (Number(s.durationSeconds) || 0), 0);

  async function save() {
    setPending(true);
    setStatus({});
    const r = await savePlanAction(orderId, { scenes, ...meta });
    setPending(false);
    setStatus(r.ok ? { message: "Plan saved." } : { error: r.error });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.88rem] text-ash">
          {scenes.length} scene{scenes.length === 1 ? "" : "s"} · {total.toFixed(1)}s planned
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              setScenes(photos.map((p) => ({ assetId: p.id, movement: CAMERA_MOVES[0], durationSeconds: 3, notes: "" })))
            }
            disabled={!photos.length}
          >
            One scene per photo
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setScenes((s) => [...s, { assetId: null, movement: CAMERA_MOVES[0], durationSeconds: 3, notes: "" }])}
          >
            Add scene
          </Button>
        </div>
      </div>
      {scenes.length ? (
        <ol className="divide-y divide-ink/10 border-y border-ink/10">
          {scenes.map((s, i) => {
            const photo = photos.find((p) => p.id === s.assetId);
            return (
              <li key={i} className="grid gap-3 py-4 sm:grid-cols-[4.5rem_1fr_auto] sm:items-start">
                <div className="relative aspect-[4/3] w-[4.5rem] overflow-hidden bg-stone">
                  {photo?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.url} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="grid gap-2 sm:grid-cols-4">
                  <label className="text-[0.8rem] text-ash sm:col-span-2">
                    Scene {i + 1} photo
                    <select
                      className="mt-1 block w-full border border-ink/20 bg-paper px-2 py-1.5 text-[0.9rem] text-ink"
                      value={s.assetId ?? ""}
                      onChange={(e) => update(i, { assetId: e.target.value || null })}
                    >
                      <option value="">— title / card —</option>
                      {photos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[0.8rem] text-ash">
                    Movement
                    <select
                      className="mt-1 block w-full border border-ink/20 bg-paper px-2 py-1.5 text-[0.9rem] text-ink"
                      value={s.movement}
                      onChange={(e) => update(i, { movement: e.target.value })}
                    >
                      {CAMERA_MOVES.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[0.8rem] text-ash">
                    Seconds
                    <input
                      type="number"
                      min={0.5}
                      max={30}
                      step={0.5}
                      className="mt-1 block w-full border border-ink/20 bg-paper px-2 py-1.5 text-[0.9rem] text-ink"
                      value={s.durationSeconds}
                      onChange={(e) => update(i, { durationSeconds: Number(e.target.value) })}
                    />
                  </label>
                  <label className="text-[0.8rem] text-ash sm:col-span-4">
                    Notes
                    <input
                      className="mt-1 block w-full border border-ink/20 bg-paper px-2 py-1.5 text-[0.9rem] text-ink"
                      value={s.notes}
                      onChange={(e) => update(i, { notes: e.target.value })}
                    />
                  </label>
                </div>
                <div className="flex gap-1 sm:flex-col">
                  <button type="button" className="border border-ink/20 px-2 py-1 text-[0.8rem]" onClick={() => move(i, -1)} aria-label={`Move scene ${i + 1} earlier`} disabled={i === 0}>
                    ↑
                  </button>
                  <button type="button" className="border border-ink/20 px-2 py-1 text-[0.8rem]" onClick={() => move(i, 1)} aria-label={`Move scene ${i + 1} later`} disabled={i === scenes.length - 1}>
                    ↓
                  </button>
                  <button type="button" className="border border-ink/20 px-2 py-1 text-[0.8rem] text-alert" onClick={() => setScenes((c) => c.filter((_, j) => j !== i))} aria-label={`Remove scene ${i + 1}`}>
                    ×
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-ash">No scenes yet.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="plan-track" label="Music track" optional>
          <TextInput id="plan-track" value={meta.musicTrack} onChange={(e) => setMeta({ ...meta, musicTrack: e.target.value })} />
        </Field>
        <Field id="plan-source" label="Music source / library" optional>
          <TextInput id="plan-source" value={meta.musicSource} onChange={(e) => setMeta({ ...meta, musicSource: e.target.value })} />
        </Field>
        <Field id="plan-licence" label="Licence reference" optional>
          <TextInput id="plan-licence" value={meta.musicLicenceRef} onChange={(e) => setMeta({ ...meta, musicLicenceRef: e.target.value })} />
        </Field>
      </div>
      <Field id="plan-notes" label="Editing notes" optional>
        <TextArea id="plan-notes" rows={3} value={meta.editingNotes} onChange={(e) => setMeta({ ...meta, editingNotes: e.target.value })} />
      </Field>
      <FormStatus error={status.error} message={status.message} />
      <Button type="button" onClick={save} pending={pending}>
        Save plan
      </Button>
    </div>
  );
}

export function DeliverableUploader({ orderId }: { orderId: string }) {
  const [kind, setKind] = useState<"preview" | "final">("preview");
  const [format, setFormat] = useState("landscape");
  const [ai, setAi] = useState(true);
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState<{ error?: string; message?: string }>({});

  async function upload() {
    if (!file) return setStatus({ error: "Choose a video file." });
    setStatus({});
    const r = await requestDeliverableUploadAction({
      orderId,
      kind,
      format,
      fileName: file.name,
      mimeType: file.type || "video/mp4",
      size: file.size,
      containsAiMotion: ai,
      notes,
    });
    if (!r.ok) return setStatus({ error: r.error });
    const { deliverableId, target } = r.data;
    setProgress(0);
    const ok = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open(target.method, target.url);
      for (const [k, v] of Object.entries(target.headers ?? {})) xhr.setRequestHeader(k, v);
      xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(file);
    });
    if (!ok) {
      setProgress(null);
      return setStatus({ error: "Upload failed. Try again." });
    }
    const c = await confirmDeliverableAction(orderId, deliverableId);
    setProgress(null);
    if (!c.ok) return setStatus({ error: c.error });
    setFile(null);
    setStatus({ message: "Uploaded. Approve QA, then publish it to the customer." });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="dl-kind" label="Type">
          <Select id="dl-kind" value={kind} onChange={(e) => setKind(e.target.value as "preview" | "final")}>
            <option value="preview">Preview</option>
            <option value="final">Final</option>
          </Select>
        </Field>
        <Field id="dl-format" label="Format">
          <Select id="dl-format" value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="landscape">Landscape 16:9</option>
            <option value="vertical">Vertical 9:16</option>
            <option value="square">Square 1:1</option>
            <option value="cutdown">Cut-down</option>
          </Select>
        </Field>
      </div>
      <Field id="dl-file" label="Video file" hint="MP4, MOV or WebM.">
        <input
          id="dl-file"
          type="file"
          accept="video/mp4,video/quicktime,video/webm"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          aria-describedby="dl-file-hint"
          className="block w-full text-[0.9rem] file:mr-4 file:border file:border-ink/20 file:bg-paper file:px-3 file:py-2"
        />
      </Field>
      <label className="flex items-start gap-3 text-[0.9rem]">
        <input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-ink)]" />
        Contains AI-generated motion (shown to the customer as a disclosure)
      </label>
      <Field id="dl-notes" label="Notes" optional>
        <TextInput id="dl-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      {progress !== null ? (
        <div role="progressbar" aria-label="Upload progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-1 bg-ink/10">
          <div className="h-full bg-bronze transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      ) : null}
      <FormStatus error={status.error} message={status.message} />
      <Button type="button" size="sm" onClick={upload} pending={progress !== null}>
        Upload deliverable
      </Button>
    </div>
  );
}

export function PublishForm({ orderId, deliverableId, published }: { orderId: string; deliverableId: string; published: boolean }) {
  const [state, action, pending] = useAdminForm(publishDeliverableAction);
  return (
    <form action={action} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="deliverableId" value={deliverableId} />
      <input type="hidden" name="publish" value={published ? "false" : "true"} />
      <Button type="submit" size="sm" variant={published ? "quiet" : "primary"} pending={pending}>
        {published ? "Withdraw" : "Publish to customer"}
      </Button>
      {state.error ? (
        <span role="alert" className="max-w-[18rem] text-right text-[0.8rem] text-alert">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}

export function RevisionResponseForm({ orderId, revisionId }: { orderId: string; revisionId: string }) {
  const [state, action, pending] = useAdminForm(respondRevisionAction);
  if (state.ok) return <FormStatus message={state.message} />;
  return (
    <form action={action} className="mt-3 space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="revisionId" value={revisionId} />
      <Field id={`rev-${revisionId}`} label="Response to customer">
        <TextArea id={`rev-${revisionId}`} name="response" rows={2} />
      </Field>
      <label className="flex items-center gap-3 text-[0.88rem]">
        <input type="checkbox" name="counts" defaultChecked className="h-4 w-4 accent-[var(--color-ink)]" />
        Counts against the included revision rounds (untick for accuracy corrections)
      </label>
      <FormStatus error={state.error} />
      <Button type="submit" size="sm" variant="secondary" pending={pending}>
        Send response
      </Button>
    </form>
  );
}
