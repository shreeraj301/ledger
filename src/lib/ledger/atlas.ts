import type { LedgerData, Drawing } from "./types";

export const projects = {
  mehta: [
    ["A-101", "Ground floor", "mehta-opening", "Living to court", 18, 57, "A-301"],
    ["A-201", "Street elevation", "mehta-house", "From the lane", 35, 77, "A-101"],
    ["A-301", "Staircase", "mehta-stair", "East stair", 44, 40, "A-102"],
    ["ID-04", "Kitchen", "mehta-kitchen", "Island and splashback", 12, 21, "A-101"],
    [
      "A-102",
      "First floor",
      "mehta-upper",
      "Bedrooms, gallery and terrace",
      24,
      13,
      "A-302",
      "The gallery looks over the stair hall. Bedroom 2 has its own bath and a way out to the terrace, which a spiral stair also reaches from the yard.",
    ],
    [
      "A-302",
      "Courtyard section",
      "mehta-court",
      "Kota paving",
      35,
      38,
      "L-01",
      "The court is open to the sky, one step below the gallery. Rain drains to the slot along the edge of the stone.",
    ],
    [
      "ID-05",
      "Study wall",
      "mehta-study",
      "Study by the court",
      50,
      30,
      "A-101",
      "The original study remains in the approved layout until the puja room variation is agreed.",
    ],
    [
      "L-01",
      "Court paving",
      "mehta-court",
      "Tree opening",
      41,
      58,
      "A-302",
      "Leave the mango opening unpaved. Confirm the site falls before setting out the Kota joints.",
    ],
  ],
  iyer: [
    [
      "A-101",
      "Apartment plan",
      "iyer-dining",
      "Dining area",
      45,
      48,
      "ID-02",
      "The dining room meets the lounge through an open span. Keep the bedroom threshold clear.",
    ],
    ["ID-02", "Living wall", "iyer-living", "Living room", 25, 63, "ID-03"],
    [
      "ID-03",
      "Media console",
      "iyer-joinery",
      "Console detail",
      20,
      48,
      "ID-02",
      "A recessed finger pull keeps the drawer fronts flush. Route cables through the open shelf.",
    ],
    ["ID-06", "Main bedroom", "iyer-bedroom", "Headboard wall", 74, 29, "A-101"],
    ["ID-07", "Guest room", "iyer-guest", "Freestanding wardrobe", 76, 69, "ID-08"],
    [
      "ID-08",
      "Guest wardrobe",
      "iyer-wardrobe",
      "Cane panels",
      82,
      58,
      "ID-07",
      "Built-in option awaiting Aditi’s decision. Retain the loose wardrobe if the extra joinery is declined.",
    ],
    [
      "E-01",
      "Lighting plan",
      "iyer-light",
      "Evening light",
      37,
      65,
      "ID-02",
      "Warm perimeter lighting washes the timber. Switch the dining pendant separately.",
    ],
    [
      "ID-01",
      "Entry joinery",
      "iyer-entry",
      "Entry console",
      48,
      81,
      "A-101",
      "A floating shoe cabinet keeps the threshold clear and frames the view into the lounge.",
    ],
  ],
  shah: [
    ["A-101", "Courtyard plan", "shah-inside", "Dining to court", 36, 38, "A-301"],
    ["A-201", "Entry elevation", "shah", "Street entrance", 59, 80, "A-401"],
    [
      "A-102",
      "First floor",
      "shah-upper",
      "Upper bridge",
      66,
      31,
      "A-202",
      "A bridge links the upper rooms around the open court. Keep the void above the frangipani.",
    ],
    [
      "A-202",
      "Balcony elevation",
      "shah-balcony",
      "Recessed balcony",
      69,
      72,
      "A-201",
      "The balcony sits behind the brick face. A planted parapet softens the view to the street.",
    ],
    [
      "A-301",
      "Dining section",
      "shah-dining",
      "Dining room",
      34,
      28,
      "A-101",
      "Bring light through the central void to the long dining table.",
    ],
    [
      "A-302",
      "Stair section",
      "shah-stair",
      "Screened stair",
      23,
      64,
      "A-401",
      "The stair rises behind a full-height perforated screen on the street side.",
    ],
    [
      "A-401",
      "Brick screen",
      "shah-screen",
      "Bond study",
      21,
      80,
      "A-302",
      "Alternate solid courses with open brickwork. Review the sightline from the street.",
    ],
    [
      "ID-01",
      "Living room",
      "shah-living",
      "Court to living",
      69,
      46,
      "A-101",
      "Sliding timber panels connect the lounge to the court.",
    ],
  ],
  fernandes: [
    ["A-101", "Ground floor", "fernandes-inside", "Veranda to kitchen", 65, 65, "A-201"],
    ["A-201", "Veranda elevation", "fernandes", "Garden veranda", 40, 80, "A-401"],
    [
      "A-102",
      "Roof plan",
      "fernandes-roof",
      "Tile eaves",
      80,
      66,
      "A-301",
      "The ridge follows the long axis of the house. The veranda sits below the main pitched roof.",
    ],
    [
      "A-301",
      "Hall section",
      "fernandes-hall",
      "Living hall",
      40,
      46,
      "A-102",
      "Exposed timber trusses span the hall above the terracotta floor.",
    ],
    [
      "A-401",
      "Veranda pier",
      "fernandes-pier",
      "Laterite base",
      23,
      71,
      "A-201",
      "The laterite bench runs between piers with a timber seat facing the garden.",
    ],
    [
      "ID-01",
      "Guest suite",
      "fernandes-suite",
      "Garden bedroom",
      20,
      53,
      "A-402",
      "The bedroom opens onto the covered walk. Leave the path to the veranda open.",
    ],
    [
      "A-402",
      "Window shutters",
      "fernandes-shutter",
      "Timber louvers",
      18,
      31,
      "ID-01",
      "Green timber louvers can stay open behind the deep plaster reveal.",
    ],
    [
      "L-01",
      "Garden approach",
      "fernandes-garden",
      "Rear garden",
      48,
      18,
      "A-101",
      "Follow the irregular stone path from the rear garden to the shaded threshold.",
    ],
  ],
} as const;
export type House = keyof typeof projects;
export type Plot = readonly [string, string, string, string, number, number, string, string?];
export const plots = (id: string): readonly Plot[] => projects[id as House] || [];
export const picture = (name: string) => "/photos/" + name + ".jpg";
export const plot = (d: Drawing) => plots(d.projectId).find((p) => p[0] === d.sheet);
export function furnish(data: LedgerData) {
  const phases = {
    mehta: "ph-m-3",
    iyer: "ph-i-2",
    shah: "shah-phase",
    fernandes: "fernandes-phase",
  };
  const dates = {
    mehta: "2026-10-05",
    iyer: "2026-10-03",
    shah: "2026-12-02",
    fernandes: "2026-10-08",
  };
  for (const house of Object.keys(projects) as House[]) {
    for (const [sheet, title, image, , , , , note] of plots(house)) {
      const existing = data.drawings.find((d) => d.projectId === house && d.sheet === sheet);
      if (existing) {
        if (["fernandes", "shah"].includes(house)) {
          const v = existing.versions[0];
          v.image = picture(image);
          for (const r of [...data.requests, ...data.decisions])
            if (r.drawingId === existing.id) r.image = v.image;
        }
        continue;
      }
      const id = house + "-" + sheet;
      data.drawings.push({
        id,
        projectId: house,
        phaseId: phases[house],
        sheet,
        title,
        discipline: sheet.startsWith("ID")
          ? "Interiors"
          : sheet.startsWith("L")
            ? "Landscape"
            : sheet.startsWith("E")
              ? "Electrical"
              : "Architecture",
        versions: [
          {
            id: id + "a",
            label: "Rev A",
            image: picture(image),
            note: note!,
            uploadedAt: dates[house] + "T09:00:00+05:30",
            status: house === "fernandes" ? "latest_approved" : "draft",
          },
        ],
      });
    }
  }
}
