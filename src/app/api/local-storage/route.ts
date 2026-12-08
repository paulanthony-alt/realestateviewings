import { createReadStream, createWriteStream, promises as fs } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import { NextResponse, type NextRequest } from "next/server";
import { uploadLimits } from "@/config/production";
import { localObjectFile, verifySignedParams } from "@/lib/backend/local/storage";
import { backendMode } from "@/lib/env";

/**
 * Development-only object storage endpoint backing signed URLs in local mode.
 * Responds 404 in any other mode.
 */

function guard() {
  return backendMode() === "local" ? null : new NextResponse("Not found", { status: 404 });
}

export async function GET(request: NextRequest) {
  const blocked = guard();
  if (blocked) return blocked;
  const params = verifySignedParams(request.nextUrl.searchParams);
  if (!params || params.m !== "GET") return new NextResponse("Forbidden", { status: 403 });
  const file = localObjectFile(params.b as never, params.p);
  let stat;
  try {
    stat = await fs.stat(file);
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
  let contentType = "application/octet-stream";
  try {
    contentType = (await fs.readFile(file + ".meta", "utf8")).trim() || contentType;
  } catch {}

  const headers: Record<string, string> = {
    "content-type": contentType,
    "cache-control": "private, max-age=300",
    "x-content-type-options": "nosniff",
    "accept-ranges": "bytes",
  };
  if (params.dn) {
    headers["content-disposition"] = `attachment; filename="${params.dn.replace(/[^A-Za-z0-9._ -]/g, "_")}"`;
  }

  // Range support so video previews can seek.
  const range = request.headers.get("range");
  const match = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
    if (start > end || start >= stat.size) {
      return new NextResponse(null, { status: 416, headers: { "content-range": `bytes */${stat.size}` } });
    }
    const stream = Readable.toWeb(createReadStream(file, { start, end })) as unknown as ReadableStream;
    return new NextResponse(stream, {
      status: 206,
      headers: { ...headers, "content-range": `bytes ${start}-${end}/${stat.size}`, "content-length": String(end - start + 1) },
    });
  }
  const stream = Readable.toWeb(createReadStream(file)) as unknown as ReadableStream;
  return new NextResponse(stream, { headers: { ...headers, "content-length": String(stat.size) } });
}

export async function PUT(request: NextRequest) {
  const blocked = guard();
  if (blocked) return blocked;
  const params = verifySignedParams(request.nextUrl.searchParams);
  if (!params || params.m !== "PUT") return new NextResponse("Forbidden", { status: 403 });
  const contentType = request.headers.get("content-type") ?? "";
  if (params.ct && contentType !== params.ct) {
    return new NextResponse("Content type does not match the signed upload", { status: 400 });
  }
  const limit = params.b === "deliverables" ? uploadLimits.deliverable.maxFileBytes : uploadLimits.maxFileBytes;
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > limit) return new NextResponse("File too large", { status: 413 });
  if (!request.body) return new NextResponse("Empty body", { status: 400 });

  const file = localObjectFile(params.b as never, params.p);
  await fs.mkdir(path.dirname(file), { recursive: true });
  let written = 0;
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      written += chunk.byteLength;
      if (written > limit) {
        controller.error(new Error("File too large"));
        return;
      }
      controller.enqueue(chunk);
    },
  });
  try {
    await pipeline(
      Readable.fromWeb(request.body.pipeThrough(counter) as unknown as WebReadableStream),
      createWriteStream(file),
    );
  } catch {
    await fs.rm(file, { force: true });
    return new NextResponse("Upload failed", { status: written > limit ? 413 : 400 });
  }
  await fs.writeFile(file + ".meta", contentType);
  return NextResponse.json({ ok: true, size: written });
}
