import type { Project, Room, Finish, ApprovalRequest, Decision } from "./types";
import { useLedger } from "./store";
import { picture } from "./atlas";
const catalog: Record<string, string[][]> = {
  mehta: [
    [
      "Kota Blue",
      "Stone",
      "Honed · 20 mm",
      "mehta-court",
      "50% 83%",
      "₹55–80 / sq ft · reference",
      "KotaStone India",
      "https://kotastonefactory.com/Assets/catalogue.pdf#page=5",
    ],
    ["Teak", "Wood", "Open riser · satin oil", "mehta-stair", "42% 65%"],
    ["Lime plaster", "Wall", "Chalk white · hand trowelled", "mehta-house", "53% 40%"],
    ["Brass", "Hardware", "Brushed · warm gold", "mehta-kitchen", "68% 51%"],
    ["Veined stone", "Stone", "Grey · full-height backsplash", "mehta-kitchen", "39% 55%"],
  ],
  iyer: [
    [
      "American walnut",
      "Wood",
      "Decorative veneer · 4 mm · 8 × 4 ft",
      "iyer-joinery",
      "45% 43%",
      "Quote required",
      "Aajjo · Pune listings",
      "https://www.aajjo.com/pune/wood-plywood-veneer-laminates/veneer-sheets",
    ],
    ["Woven cane", "Fibre", "Natural open weave", "iyer-wardrobe", "64% 45%"],
    ["Linen", "Textile", "Flax · plain weave", "iyer-bedroom", "46% 76%"],
    ["Travertine", "Stone", "Ivory · honed", "iyer-living", "54% 89%"],
    ["Teak", "Wood", "Satin finish", "iyer-dining", "50% 61%"],
  ],
  shah: [
    [
      "Clay jaali",
      "Brick",
      "Red clay · 8 × 8 in reference",
      "shah-screen",
      "43% 51%",
      "₹100 / piece · reference",
      "Stone Studio · Pune",
      "https://www.indiamart.com/stonestudio/clay-brick-jaali.html",
    ],
    ["Wire-cut brick", "Brick", "Exposed · red earth", "shah", "10% 78%"],
    ["Concrete", "Wall", "Natural grey · exposed", "shah-stair", "48% 62%"],
    ["Teak", "Wood", "Slatted soffit · oiled", "shah-balcony", "54% 12%"],
  ],
  fernandes: [
    [
      "Mangalore tile",
      "Clay",
      "Double groove · 406 × 254 mm",
      "fernandes-roof",
      "40% 24%",
      "Quote required",
      "St. Francis Clay Products",
      "https://www.stfrancisclayproducts.in/roofing-tiles.html",
    ],
    ["Laterite", "Stone", "Red · exposed pier", "fernandes-pier", "34% 45%"],
    ["Terracotta", "Clay", "Burnished floor tile", "fernandes-hall", "50% 84%"],
    ["Timber louvers", "Wood", "Bottle green · painted", "fernandes-shutter", "30% 50%"],
    ["Lime plaster", "Wall", "Ivory · hand applied", "fernandes", "30% 60%"],
  ],
};
const spaces: Record<string, string[]> = {
  mehta: [
    "Courtyard|A-101 A-302 L-01 A-201|012",
    "Staircase|A-301 A-102 A-101|12",
    "Kitchen|ID-04 A-101|143",
    "Study|ID-05 A-101|120",
  ],
  iyer: [
    "Living room|ID-02 ID-03 E-01 A-101|023",
    "Guest room|ID-07 ID-08|102",
    "Main bedroom|ID-06|024",
    "Dining|A-101 ID-01|431",
  ],
  shah: [
    "Courtyard|A-101 A-301 ID-01|123",
    "Entrance|A-201 A-401 A-302|012",
    "Balcony|A-202 A-102|312",
  ],
  fernandes: [
    "Veranda|A-201 A-401 L-01|120",
    "Living hall|A-301 A-101|204",
    "Guest suite|ID-01 A-402|342",
    "Roof|A-102 A-301|03",
  ],
};
export function finishes(p: Project): Finish[] {
  return [
    ...(catalog[p.id] || []).map(
      ([name, category, spec, image, position, rate, supplier, source], i) => ({
        id: String(i),
        name,
        category,
        spec,
        photo: picture(image),
        position,
        rate,
        supplier,
        source,
        care: (
          {
            Wood: "Dust with a soft dry cloth. Check the finish before applying oil.",
            Stone: "Use a pH-neutral cleaner. Avoid acidic descalers.",
            Fibre: "Dust gently with a soft brush. Keep away from standing water.",
            Textile: "Blot spills and check the cleaning label before washing.",
            Brick: "Use a soft brush. Inspect joints after the monsoon.",
            Clay: "Inspect for cracks. Ask the installer about replacement tiles.",
            Wall: "Dust gently. Test any cleaning method on a hidden area.",
            Hardware: "Wipe dry. Avoid abrasives on the finish.",
          } as Record<string, string>
        )[category],
      }),
    ),
    ...(p.finishes || []),
  ];
}
export function rooms(p: Project): Room[] {
  return [
    ...(spaces[p.id] || []).map((row) => {
      const [name, s, f] = row.split("|");
      return { name, sheets: s.split(" "), finishes: f.split("") };
    }),
    ...(p.rooms || []),
  ];
}
export function updateProject(id: string, changes: Partial<Project>) {
  useLedger.setState((s) => ({
    projects: s.projects.map((p) => (p.id === id ? { ...p, ...changes } : p)),
  }));
}
export function patchReview(id: string, changes: Partial<ApprovalRequest>) {
  useLedger.setState((s) => ({
    requests: s.requests.map((r) => (r.id === id ? { ...r, ...changes } : r)),
  }));
}
export function updateDecision(id: string, changes: Partial<Decision>) {
  useLedger.setState((s) => ({
    decisions: s.decisions.map((d) => (d.id === id ? { ...d, ...changes } : d)),
  }));
}
export const day = (s: string) => new Date(Date.parse(s) + 19800000).toISOString().slice(0, 10);
export const shareable = (d: Decision) => d.source === "approval_request" && d.status !== "pending";
export const selectedBoard = (r: ApprovalRequest) =>
  r.options?.find((o) => o.id === r.selectedOptionId)?.board;
