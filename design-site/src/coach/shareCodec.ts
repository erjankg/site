// Board ↔ URL-safe string for share links (`#coach?b=<code>`).
// "z" + base64url(deflate-raw(JSON)) when CompressionStream exists, else "j" + base64url(JSON).
// Bundle line ~1754.
import { type Board } from "./boardConfig";

// min: fS
export async function encodeBoard(e: Board): Promise<string> {
  const a = JSON.stringify(e);
  try {
    const n = new CompressionStream("deflate-raw"),
      t = await new Response(new Blob([a]).stream().pipeThrough(n)).arrayBuffer();
    return "z" + toBase64Url(new Uint8Array(t));
  } catch {
    return "j" + toBase64Url(new TextEncoder().encode(a));
  }
}

// min: bS — returns null on any error
export async function decodeBoard(e: string): Promise<Board | null> {
  try {
    const a = fromBase64Url(e.slice(1));
    if (e[0] === "z") {
      const n = new DecompressionStream("deflate-raw");
      return JSON.parse(await new Response(new Blob([a]).stream().pipeThrough(n)).text());
    }
    return JSON.parse(new TextDecoder().decode(a));
  } catch {
    return null;
  }
}

// min: Ym
const toBase64Url = (e: Uint8Array) =>
  btoa(String.fromCharCode(...e))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
// min: wS
const fromBase64Url = (e: string) => Uint8Array.from(atob(e.replace(/-/g, "+").replace(/_/g, "/")), (a) => a.charCodeAt(0));
