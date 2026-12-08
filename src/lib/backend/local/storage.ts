import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { localDataDir } from "@/lib/env";
import type { Bucket, Storage } from "../types";
import { sign, verifySignature } from "./crypto";

/**
 * Local filesystem storage with HMAC-signed, expiring URLs — the same access
 * model as Supabase signed URLs, so application code is identical.
 */

export const LOCAL_BUCKETS: Bucket[] = ["order-uploads", "deliverables"];

export function safeObjectPath(p: string): string | null {
  if (!p || p.length > 512) return null;
  if (p.startsWith("/") || p.includes("\\") || p.includes("\0")) return null;
  const parts = p.split("/");
  if (parts.some((s) => s === "" || s === "." || s === "..")) return null;
  if (!parts.every((s) => /^[A-Za-z0-9._-]+$/.test(s))) return null;
  return p;
}

export function localObjectFile(bucket: Bucket, objectPath: string) {
  const safe = safeObjectPath(objectPath);
  if (!safe || !LOCAL_BUCKETS.includes(bucket)) throw new Error("Invalid storage path");
  return path.join(process.cwd(), localDataDir(), "storage", bucket, safe);
}

export interface SignedParams {
  b: string;
  p: string;
  m: "GET" | "PUT";
  e: string;
  ct?: string;
  dn?: string;
}

export function canonical(params: SignedParams) {
  return [params.m, params.b, params.p, params.e, params.ct ?? "", params.dn ?? ""].join("\n");
}

function signedUrl(params: SignedParams) {
  const qs = new URLSearchParams({ ...params, s: sign(canonical(params)) } as Record<string, string>);
  return `/api/local-storage?${qs.toString()}`;
}

export function verifySignedParams(q: URLSearchParams): SignedParams | null {
  const params: SignedParams = {
    b: q.get("b") ?? "",
    p: q.get("p") ?? "",
    m: (q.get("m") ?? "") as "GET" | "PUT",
    e: q.get("e") ?? "",
    ...(q.get("ct") !== null ? { ct: q.get("ct")! } : {}),
    ...(q.get("dn") !== null ? { dn: q.get("dn")! } : {}),
  };
  const s = q.get("s") ?? "";
  if (!verifySignature(canonical(params), s)) return null;
  if (!/^\d+$/.test(params.e) || Number(params.e) * 1000 < Date.now()) return null;
  if (!LOCAL_BUCKETS.includes(params.b as Bucket) || !safeObjectPath(params.p)) return null;
  return params;
}

const exp = (seconds: number) => String(Math.floor(Date.now() / 1000) + seconds);

export const localStorage: Storage = {
  async createUploadTarget(bucket, objectPath, contentType) {
    if (!safeObjectPath(objectPath)) throw new Error("Invalid storage path");
    return {
      url: signedUrl({ b: bucket, p: objectPath, m: "PUT", e: exp(60 * 30), ct: contentType }),
      method: "PUT",
      headers: { "content-type": contentType },
    };
  },
  async createDownloadUrl(bucket, objectPath, expiresIn, downloadName) {
    if (!safeObjectPath(objectPath)) throw new Error("Invalid storage path");
    return signedUrl({
      b: bucket,
      p: objectPath,
      m: "GET",
      e: exp(expiresIn),
      ...(downloadName ? { dn: downloadName } : {}),
    });
  },
  async stat(bucket, objectPath) {
    try {
      const s = await fs.stat(localObjectFile(bucket, objectPath));
      let contentType: string | null = null;
      try {
        contentType = (await fs.readFile(localObjectFile(bucket, objectPath) + ".meta", "utf8")).trim() || null;
      } catch {}
      return { size: s.size, contentType };
    } catch {
      return null;
    }
  },
  async remove(bucket, paths) {
    await Promise.all(
      paths.map(async (p) => {
        const f = localObjectFile(bucket, p);
        await fs.rm(f, { force: true });
        await fs.rm(f + ".meta", { force: true });
      }),
    );
  },
};
