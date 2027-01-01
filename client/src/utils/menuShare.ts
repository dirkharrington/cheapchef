import { WeeklyMenuSchema } from "../../../shared/schemas";
import type { WeeklyMenu } from "../../../shared/types";

const HASH_PREFIX = "#plan=";

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function compressBytes(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const cs = new CompressionStream("deflate-raw");
    const stream = new Blob([new Uint8Array(input)]).stream().pipeThrough(cs);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

async function decompressBytes(input: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const ds = new DecompressionStream("deflate-raw");
    const stream = new Blob([new Uint8Array(input)]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

export async function encodeMenuToShareHash(menu: WeeklyMenu): Promise<string> {
  const json = JSON.stringify(menu);
  const rawBytes = new TextEncoder().encode(json);
  const compressed = await compressBytes(rawBytes);
  if (compressed && compressed.length < rawBytes.length) {
    return `${HASH_PREFIX}z1.${bytesToBase64Url(compressed)}`;
  }
  return `${HASH_PREFIX}p1.${bytesToBase64Url(rawBytes)}`;
}

export async function decodeMenuFromShareHash(hash: string): Promise<WeeklyMenu | null> {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  const payload = hash.slice(HASH_PREFIX.length);
  const dotIdx = payload.indexOf(".");
  if (dotIdx === -1) return null;

  const version = payload.slice(0, dotIdx);
  const encoded = payload.slice(dotIdx + 1);
  if (!encoded) return null;

  try {
    const bytes = base64UrlToBytes(encoded);
    let jsonBytes: Uint8Array | null = null;
    if (version === "z1") {
      jsonBytes = await decompressBytes(bytes);
    } else if (version === "p1") {
      jsonBytes = bytes;
    } else {
      return null;
    }
    if (!jsonBytes) return null;

    const jsonText = new TextDecoder().decode(jsonBytes);
    const parsed = WeeklyMenuSchema.safeParse(JSON.parse(jsonText));
    if (!parsed.success) return null;
    return parsed.data as WeeklyMenu;
  } catch {
    return null;
  }
}
