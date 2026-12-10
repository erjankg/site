// Кодирование доски в ссылку (#coach?b=...): deflate-raw + base64url с префиксом "z", фолбэк — JSON с префиксом "j".

// min: Ym — bytes → base64url
const toB64Url = (e: Uint8Array) =>
  btoa(String.fromCharCode(...e)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
// min: wS — base64url → bytes
const fromB64Url = (e: string) =>
  Uint8Array.from(atob(e.replace(/-/g, "+").replace(/_/g, "/")), (a) => a.charCodeAt(0));

// min: fS
export async function encodeBoard(board: unknown) {
  const json = JSON.stringify(board);
  try {
    const cs = new CompressionStream("deflate-raw");
    const buf = await new Response(new Blob([json]).stream().pipeThrough(cs)).arrayBuffer();
    return "z" + toB64Url(new Uint8Array(buf));
  } catch {
    return "j" + toB64Url(new TextEncoder().encode(json));
  }
}

// min: bS
export async function decodeBoard(s: string) {
  try {
    const bytes = fromB64Url(s.slice(1));
    if (s[0] === "z") {
      const ds = new DecompressionStream("deflate-raw");
      return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(ds)).text());
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
