"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  confirmUploadAction,
  listDraftAssetsAction,
  removeAssetAction,
  reorderAssetsAction,
  requestUploadAction,
} from "@/app/actions/orders";
import { uploadLimits } from "@/config/production";
import { validateUploadMeta } from "@/lib/domain/schemas";

type ItemStatus = "queued" | "uploading" | "done" | "error";

interface Item {
  key: string;
  fileName: string;
  size: number;
  mimeType: string;
  previewUrl: string | null;
  progress: number;
  status: ItemStatus;
  error?: string;
  assetId?: string;
  file?: File;
}

const MB = 1024 * 1024;
const CONCURRENCY = 3;

function formatBytes(n: number) {
  return n >= MB ? `${(n / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function canPreview(mime: string) {
  return ["image/jpeg", "image/png", "image/webp", "image/svg+xml"].includes(mime);
}

/** PUTs a file to a signed URL, reporting progress. */
function putWithProgress(
  target: { url: string; method: "PUT"; headers: Record<string, string> },
  file: File,
  onProgress: (fraction: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(target.method, target.url);
    for (const [k, v] of Object.entries(target.headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.status === 413 ? "This file is too large." : "The upload was rejected."));
    xhr.onerror = () => reject(new Error("Network error — check your connection and try again."));
    xhr.send(file);
  });
}

export function PhotoUploader({
  orderId,
  kind = "source_photo",
  max,
  recommended,
  onCountChange,
  label = "Add photographs",
}: {
  orderId: string;
  kind?: "source_photo" | "brand_logo";
  max: number;
  recommended?: number;
  onCountChange?: (n: number) => void;
  label?: string;
}) {
  const inputId = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [dragKey, setDragKey] = useState<string | null>(null);
  const active = useRef(0);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;

  const accepted = kind === "brand_logo" ? uploadLimits.logo.acceptedMimeTypes : uploadLimits.acceptedMimeTypes;
  const done = items.filter((i) => i.status === "done");

  useEffect(() => {
    onCountChange?.(done.length);
  }, [done.length, onCountChange]);

  // Restore previously uploaded files for this order.
  useEffect(() => {
    let cancelled = false;
    listDraftAssetsAction(orderId, kind).then((r) => {
      if (cancelled) return;
      if (!r.ok) setLoadError(r.error);
      else
        setItems(
          r.data!.assets.map((a) => ({
            key: a.id,
            assetId: a.id,
            fileName: a.fileName,
            size: a.size,
            mimeType: a.mimeType,
            previewUrl: canPreview(a.mimeType) ? a.url : null,
            progress: 1,
            status: "done" as const,
          })),
        );
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [orderId, kind]);

  const patch = useCallback((key: string, p: Partial<Item>) => {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...p } : i)));
  }, []);

  const pump = useCallback(() => {
    while (active.current < CONCURRENCY) {
      const next = itemsRef.current.find((i) => i.status === "queued");
      if (!next || !next.file) return;
      active.current++;
      next.status = "uploading"; // mark synchronously so it isn't picked twice
      patch(next.key, { status: "uploading", progress: 0 });
      const file = next.file;
      (async () => {
        let assetId: string | undefined;
        try {
          const req = await requestUploadAction({ orderId, kind, fileName: file.name, mimeType: file.type, size: file.size });
          if (!req.ok) throw new Error(req.error);
          assetId = req.data!.assetId;
          await putWithProgress(req.data!.target, file, (f) => patch(next.key, { progress: f }));
          const conf = await confirmUploadAction(assetId);
          if (!conf.ok) throw new Error(conf.error);
          patch(next.key, { status: "done", progress: 1, assetId, file: undefined });
          setAnnounce(`${file.name} uploaded.`);
        } catch (e) {
          if (assetId) await removeAssetAction(assetId).catch(() => undefined);
          const message = e instanceof Error ? e.message : "Upload failed.";
          patch(next.key, { status: "error", error: message, assetId: undefined });
          setAnnounce(`${file.name} failed: ${message}`);
        } finally {
          active.current--;
          setTimeout(pump, 0);
        }
      })();
    }
  }, [orderId, kind, patch]);

  function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    const remaining = max - itemsRef.current.filter((i) => i.status !== "error").length;
    const accepted: Item[] = [];
    const rejected: Item[] = [];
    files.forEach((file, idx) => {
      const key = `${Date.now()}-${idx}-${file.name}`;
      const base = { key, fileName: file.name, size: file.size, mimeType: file.type, progress: 0 };
      const v = validateUploadMeta({ kind, mimeType: file.type || "", size: file.size, fileName: file.name });
      if (!v.ok) rejected.push({ ...base, previewUrl: null, status: "error", error: v.error });
      else if (accepted.length >= remaining)
        rejected.push({ ...base, previewUrl: null, status: "error", error: `Your package allows up to ${max} files.` });
      else accepted.push({ ...base, file, status: "queued", previewUrl: canPreview(file.type) ? URL.createObjectURL(file) : null });
    });
    const next = [...itemsRef.current, ...accepted, ...rejected];
    itemsRef.current = next;
    setItems(next);
    setAnnounce(`${accepted.length} file${accepted.length === 1 ? "" : "s"} added${rejected.length ? `, ${rejected.length} could not be added` : ""}.`);
    setTimeout(pump, 0);
  }

  async function remove(item: Item) {
    if (item.status === "uploading") return;
    if (item.assetId) {
      const r = await removeAssetAction(item.assetId);
      if (!r.ok) {
        patch(item.key, { error: r.error });
        return;
      }
    }
    if (item.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(item.previewUrl);
    setItems((prev) => prev.filter((i) => i.key !== item.key));
    setAnnounce(`${item.fileName} removed.`);
  }

  const persistOrder = useCallback(
    (list: Item[]) => {
      const ids = list.filter((i) => i.status === "done" && i.assetId).map((i) => i.assetId!);
      if (ids.length) reorderAssetsAction(orderId, ids);
    },
    [orderId],
  );

  function move(key: string, delta: number) {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      const to = idx + delta;
      if (idx < 0 || to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [it] = next.splice(idx, 1);
      next.splice(to, 0, it);
      persistOrder(next);
      setAnnounce(`${it.fileName} moved to position ${to + 1}.`);
      return next;
    });
  }

  function dropOn(targetKey: string) {
    if (!dragKey || dragKey === targetKey) return;
    setItems((prev) => {
      const from = prev.findIndex((i) => i.key === dragKey);
      const to = prev.findIndex((i) => i.key === targetKey);
      const next = [...prev];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it);
      persistOrder(next);
      return next;
    });
    setDragKey(null);
  }

  const uploading = items.some((i) => i.status === "uploading" || i.status === "queued");

  return (
    <div>
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`relative flex flex-col items-center justify-center border border-dashed px-6 py-12 text-center transition-colors ${dragOver ? "border-ink bg-stone" : "border-ink/35 bg-paper"}`}
      >
        <p className="font-serif text-[1.6rem] leading-tight">
          {kind === "brand_logo" ? "Drop your logo here" : "Drop photographs here"}
        </p>
        <p className="mt-2 text-[0.92rem] text-ash">
          {kind === "brand_logo"
            ? "PNG with transparency or SVG preferred, up to 5 MB."
            : `JPEG, PNG, WebP or HEIC · up to ${uploadLimits.maxFileBytes / MB} MB each · ${max} files maximum`}
        </p>
        <label
          htmlFor={inputId}
          className="mt-6 inline-flex h-12 cursor-pointer items-center border border-ink px-6 text-[0.9rem] font-medium transition-colors hover:bg-ink hover:text-limestone focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-bronze"
        >
          {label}
          <input
            id={inputId}
            type="file"
            multiple={kind !== "brand_logo"}
            accept={[...accepted, ...(kind === "source_photo" ? uploadLimits.acceptedExtensions : [])].join(",")}
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-3 text-[0.9rem]">
        <p>
          <span className="font-medium">{done.length}</span> of {max} uploaded
          {recommended ? <span className="text-ash"> · {recommended} or more recommended</span> : null}
        </p>
        {items.length > 1 && kind === "source_photo" ? (
          <p className="text-ash">Drag, or use the arrows, to suggest an order.</p>
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {loading ? <p className="mt-6 text-ash">Loading your uploads…</p> : null}
      {loadError ? <p className="mt-6 text-alert">{loadError}</p> : null}

      {items.length ? (
        <ol className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4" aria-label="Uploaded files">
          {items.map((item, i) => (
            <li
              key={item.key}
              draggable={item.status === "done"}
              onDragStart={() => setDragKey(item.key)}
              onDragOver={(e) => dragKey && e.preventDefault()}
              onDrop={(e) => {
                if (dragKey) {
                  e.preventDefault();
                  dropOn(item.key);
                }
              }}
              className={`group ${dragKey === item.key ? "opacity-50" : ""}`}
            >
              <div className={`relative aspect-[3/2] overflow-hidden bg-stone ${item.status === "error" ? "outline outline-1 outline-alert" : ""}`}>
                {item.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- private signed / blob URLs
                  <img src={item.previewUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="label absolute inset-0 flex items-center justify-center p-3 text-center text-ash">
                    {item.mimeType.includes("hei") ? "HEIC · preview after processing" : "No preview"}
                  </span>
                )}
                <span className="label absolute left-2 top-2 bg-limestone/90 px-1.5 py-0.5 text-[0.62rem] text-ink">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {item.status === "uploading" || item.status === "queued" ? (
                  <span className="absolute inset-x-0 bottom-0 h-1 bg-ink/20">
                    <span
                      className="block h-full bg-ink transition-[width] duration-200"
                      style={{ width: `${Math.round(item.progress * 100)}%` }}
                    />
                  </span>
                ) : null}
              </div>
              <div className="mt-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[0.85rem]" title={item.fileName}>
                    {item.fileName}
                  </p>
                  <p className={`text-[0.78rem] ${item.status === "error" ? "text-alert" : "text-ash"}`}>
                    {item.status === "error"
                      ? item.error
                      : item.status === "done"
                        ? formatBytes(item.size)
                        : item.status === "queued"
                          ? "Waiting…"
                          : `Uploading ${Math.round(item.progress * 100)}%`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center">
                  {kind === "source_photo" && item.status === "done" ? (
                    <>
                      <button type="button" onClick={() => move(item.key, -1)} disabled={i === 0} className="flex h-8 w-7 items-center justify-center text-ash hover:text-ink disabled:opacity-30" aria-label={`Move ${item.fileName} earlier`}>
                        ←
                      </button>
                      <button type="button" onClick={() => move(item.key, 1)} disabled={i === items.length - 1} className="flex h-8 w-7 items-center justify-center text-ash hover:text-ink disabled:opacity-30" aria-label={`Move ${item.fileName} later`}>
                        →
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    disabled={item.status === "uploading"}
                    className="flex h-8 w-8 items-center justify-center text-ash hover:text-alert disabled:opacity-30"
                    aria-label={`Remove ${item.fileName}`}
                  >
                    ×
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {uploading ? (
        <p className="mt-6 text-[0.9rem] text-ash" role="status">
          Uploading — please keep this page open.
        </p>
      ) : null}
    </div>
  );
}
