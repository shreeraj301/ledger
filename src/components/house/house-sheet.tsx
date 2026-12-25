import { useMemo } from "react";
import { drawSheet } from "@/lib/house/sheets";
import { formatDay } from "@/lib/ledger/format";
import type { Drawing, DrawingVersion } from "@/lib/ledger/types";

/** A sheet of the Mehta house. The drawing comes from the same plan as the 3D house. */
export function HouseSheet({ d, v }: { d: Drawing; v: DrawingVersion }) {
  const body = useMemo(() => drawSheet(d.sheet, v.label) ?? "", [d.sheet, v.label]);
  return (
    <svg
      className="sheet plan4"
      viewBox="0 0 1200 750"
      role="img"
      aria-label={`${d.title} ${v.label}`}
      fontFamily="Mona Sans Variable, Arial, sans-serif"
    >
      <rect width="1200" height="750" fill="#fdfefb" />
      <g dangerouslySetInnerHTML={{ __html: body }} />
      <path
        stroke="#a9b8a6"
        fill="none"
        d="M20 20H1180V730H20ZM20 646H1180M724 646V730M977 646V730"
      />
      <g fill="#17362d">
        <text x="48" y="684" fontSize="20" fontWeight="600">
          Mehta residence
        </text>
        <text x="48" y="708" fontSize="14.5" fill="#4c6459">
          Koregaon Park, Pune
        </text>
        <text x="696" y="684" fontSize="14.5" textAnchor="end" fill="#4c6459">
          Made by Shreeraj Inc.
        </text>
        <text x="696" y="708" fontSize="14.5" textAnchor="end" fill="#4c6459">
          For review, not for construction
        </text>
        <text x="748" y="684" fontSize="18" fontWeight="600">
          {d.title}
        </text>
        <text x="748" y="708" fontSize="14.5" fill="#4c6459">
          {formatDay(v.uploadedAt)}
        </text>
        <text x="1001" y="688" fontSize="26" fontWeight="600">
          {d.sheet}
        </text>
        <text x="1001" y="710" fontSize="14.5" fill="#4c6459">
          {v.label}
        </text>
      </g>
    </svg>
  );
}
