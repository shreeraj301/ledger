import type { Board, Finish } from "@/lib/ledger/types";
import { Photo } from "./primitives";

export function Swatch({ item }: { item: Finish }) {
  return (
    <span className="sw5" style={{ transformOrigin: item.position, objectPosition: item.position }}>
      <Photo src={item.photo} alt={item.name} />
    </span>
  );
}
export function Palette({ board: b }: { board: Board }) {
  return (
    <span className="palette5">
      {b.items.map((x, i) => (
        <span key={x.id} style={{ flex: b.weights[i] }}>
          <Swatch item={x} />
          <b>{String(i + 1).padStart(2, "0")}</b>
        </span>
      ))}
    </span>
  );
}
