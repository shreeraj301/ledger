import type { Project, Drawing, DrawingVersion, Board } from "@/lib/ledger/types";
import { library } from "./report";
import { photoSource } from "./primitives";
import { asset } from "./assets";
export type Page = {
  title: string;
  lines: string[];
  photo?: string;
  sheet?: { d: Drawing; v: DrawingVersion };
  board?: Board;
};
export async function savePages(p: Project, pages: Page[], zip = false) {
  await library("PDFLib", "writer.js");
  const { PDFDocument, rgb } = (window as any).PDFLib,
    pdf = await PDFDocument.create(),
    font = await pdf.embedFont("Helvetica"),
    bold = await pdf.embedFont("Helvetica-Bold"),
    ink = rgb(0.15, 0.145, 0.12),
    red = rgb(0.72, 0.24, 0);
  const files: Record<string, Uint8Array> = {},
    name = "Ledger-" + p.id + (pages[0]?.board ? "-boards" : "-handover");
  const images = new Map<string, any>();
  async function image(url: string) {
    if (images.has(url)) return images.get(url);
    const img = new Image();
    img.src = photoSource(url);
    await img.decode();
    const canvas = document.createElement("canvas"),
      ratio = Math.min(1, 2750 / img.naturalWidth);
    canvas.width = Math.round(img.naturalWidth * ratio);
    canvas.height = Math.round(img.naturalHeight * ratio);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const pic = await pdf.embedJpg(canvas.toDataURL("image/jpeg", 0.94));
    images.set(url, pic);
    return pic;
  }
  const extra: Promise<void>[] = [];
  const measure = document.createElement("canvas").getContext("2d")!;
  const unicode = (s: string) => /[^ -~ -ÿ]/.test(s);
  function render(page: any, text: string, y: number, size: number, heavy: boolean, head: boolean) {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = Math.ceil(7 * size);
    const ctx = canvas.getContext("2d")!;
    ctx.font = (heavy ? "bold " : "") + size * 4 + "px Arial";
    ctx.fillStyle = head ? "#1f5a43" : "#17362d";
    ctx.fillText(text, 0, 5 * size, 2040);
    extra.push(
      pdf.embedPng(canvas.toDataURL()).then((img: any) => {
        page.drawImage(img, { x: 42, y: y - size * 0.5, width: 512, height: canvas.height / 4 });
      }),
    );
  }
  const safe = (t: string) =>
    t
      .replace(/₹/g, "Rs. ")
      .replace(/[–—]/g, "-")
      .replace(/[^\x20-\x7e\xa0-\xff]/g, " ");
  for (const [i, x] of pages.entries()) {
    let page: any,
      y = 0;
    const line = (s: string, size = 12, f = font, color = ink) => {
      if (y < 62) start();
      if (unicode(s)) render(page, s, y, size, f === bold, color === red);
      else page.drawText(safe(s), { x: 42, y, size, font: f, color });
      y -= size * 1.5;
    };
    function start() {
      page = pdf.addPage([595, 842]);
      y = 788;
      line(p.shortName.slice(0, 48) + "   /   " + p.firm.slice(0, 42), 10, font, red);
      page.drawText(String(pdf.getPageCount()).padStart(2, "0"), {
        x: 528,
        y: 32,
        size: 10,
        font,
        color: ink,
      });
      y -= 32;
    }
    function para(t: string, size = 12, f = font) {
      t = t.replace(/₹/g, "Rs. ");
      let value = "";
      measure.font = (f === bold ? "bold " : "") + size + "px Arial";
      const width = (s: string) =>
        unicode(s) ? measure.measureText(s).width : f.widthOfTextAtSize(s, size);
      for (const part of t.split(/\s+/)) {
        if (width(value + " " + part) > 508 && value) {
          line(value, size, f);
          value = "";
        }
        for (const ch of (value ? " " : "") + part) {
          if (width(value + ch) > 508) {
            line(value, size, f);
            value = "";
          }
          value += ch;
        }
      }
      if (value) line(value, size, f);
      y -= 10;
    }
    start();
    para(x.title, 24, bold);
    async function place(url: string, max = 420) {
      const pic = await image(url),
        s = Math.min(511 / pic.width, max / pic.height),
        width = pic.width * s,
        height = pic.height * s;
      page.drawImage(pic, { x: (595 - width) / 2, y: y - height, width, height });
      y -= height + 28;
    }
    if (x.sheet) {
      const { v } = x.sheet;
      if (v.file) {
        await place(v.image);
        if (zip)
          files["Drawings/" + (i + 1) + "-" + v.file.name.replace(/[^a-zA-Z0-9_.-]/g, "_")] =
            new Uint8Array(await (await asset(v.file.key)).arrayBuffer());
      } else {
        const svg = document
          .querySelector("#book-sheet-" + i + " svg")
          ?.cloneNode(true) as SVGSVGElement;
        if (!svg) throw Error("Drawing unavailable. Reopen the book.");
        const view = svg.viewBox.baseVal;
        svg.setAttribute("width", "3000");
        svg.setAttribute("height", String((3000 * view.height) / view.width));
        svg.style.background = "white";
        const xml = new XMLSerializer().serializeToString(svg),
          url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
        try {
          await place(url);
        } finally {
          URL.revokeObjectURL(url);
        }
        if (zip)
          files["Drawings/" + x.sheet.d.sheet.replace(/[^\w-]/g, "_") + "-" + (i + 1) + ".svg"] =
            new TextEncoder().encode(xml);
      }
    } else if (x.photo) await place(x.photo, 480);
    if (x.board && x.board.items.length) {
      const canvas = document.createElement("canvas");
      canvas.width = 2555;
      canvas.height = 1340;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      let left = 0;
      const total = x.board.weights.reduce((a, b) => a + b, 0);
      for (const [j, a] of x.board.items.entries()) {
        const img = new Image();
        img.src = photoSource(a.photo);
        await img.decode();
        const w = (canvas.width * x.board.weights[j]) / total,
          h = canvas.height;
        const [px, py] = a.position.split(" ").map((s) => parseFloat(s) / 100);
        const scale = Math.max(w / img.width, h / img.height) * 2.2;
        ctx.drawImage(
          img,
          (img.width - w / scale) * px,
          (img.height - h / scale) * py,
          w / scale,
          h / scale,
          left,
          0,
          w - 8,
          h,
        );
        left += w;
      }
      const pic = await pdf.embedJpg(canvas.toDataURL("image/jpeg", 0.94));
      page.drawImage(pic, { x: 42, y: y - 268, width: 511, height: 268 });
      y -= 300;
    }
    for (const t of x.lines) para(t);
  }
  await Promise.all(extra);
  const bytes = await pdf.save();
  files[name + ".pdf"] = bytes;
  if (zip) await library("fflate", "zip.js");
  const url = URL.createObjectURL(
    new Blob([zip ? (window as any).fflate.zipSync(files, { level: 0 }) : bytes], {
      type: zip ? "application/zip" : "application/pdf",
    }),
  );
  const a = document.createElement("a");
  a.download = name + (zip ? ".zip" : ".pdf");
  a.href = url;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
