// Картинка шага: копия SVG доски, все иконки вшиваются внутрь (иначе в PNG вместо чемпионов пустые квадраты).
const SIZE = 1600;
const TOKEN = 2.1; // во столько раз фишка на картинке крупнее сетки 32 px

async function inline(url: string): Promise<string> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`icon ${r.status}`);
  const b = await r.blob();
  return new Promise((ok, no) => {
    const f = new FileReader();
    f.onload = () => ok(f.result as string);
    f.onerror = () => no(f.error);
    f.readAsDataURL(b);
  });
}

export async function exportPng(svg: SVGSVGElement, name: string) {
  const c = svg.cloneNode(true) as SVGSVGElement;
  c.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  c.setAttribute("viewBox", "0 0 100 100");
  c.setAttribute("width", String(SIZE));
  c.setAttribute("height", String(SIZE));
  c.removeAttribute("class");
  c.setAttribute("style", `--u:${(100 / SIZE) * TOKEN};font-family:system-ui,sans-serif`);
  await Promise.all([...c.querySelectorAll("image")].map(async (i) => i.setAttribute("href", await inline(i.getAttribute("href")!))));
  const img = new Image();
  img.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: "image/svg+xml" }));
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  cv.getContext("2d")!.drawImage(img, 0, 0, SIZE, SIZE);
  URL.revokeObjectURL(img.src);
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/png"));
  if (!blob) throw new Error("png");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
