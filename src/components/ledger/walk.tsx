import { useState } from "react";
import { useProjectData } from "@/lib/ledger/use-project";
import { formatDay } from "@/lib/ledger/format";
import type { Drawing, DrawingVersion } from "@/lib/ledger/types";
import { Modal } from "./shell";
import { Sheet } from "./sheet";
import { Photo } from "./primitives";
import { Segments } from "./parts";

export function Walk({
  d,
  v,
  client = false,
}: {
  d: Drawing;
  v: DrawingVersion;
  client?: boolean;
}) {
  const [open, show] = useState(false),
    [step, set] = useState(0),
    [mode, switchTo] = useState("Pair"),
    { requests } = useProjectData(d.projectId);
  const prev = d.versions
    .filter(
      (x) =>
        x.uploadedAt < v.uploadedAt &&
        (!client ||
          x.id === "ver-m-plan-a" ||
          x.id === "ver-m-kit-a" ||
          requests.some((r) => r.versionId === x.id)),
    )
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))[0];
  if (!prev) return null;
  const plan = v.id === "ver-m-plan-b",
    kit = v.id === "ver-m-kit-b";
  const steps = plan
    ? [
        "The stair leaves the mango roots and moves into its own drum on the east.",
        "Three arches open the living room to the court, where there was one.",
        "Living and dining become two places in the same hall.",
      ]
    : kit
      ? ["Compare the length of the island.", "Look at the stone splashback and brass tap."]
      : [v.note || "Compare the two issues."];
  return (
    <>
      <button className="more" onClick={() => show(true)}>
        Walk through revisions ↗
      </button>
      {open && (
        <Modal wide title={d.sheet + " · " + d.title} close={() => show(false)}>
          <div className="stack5">
            <Segments
              label="Comparison"
              items={["Pair", "Before", "After"]}
              value={mode}
              set={switchTo}
            />
            <div className={mode === "Pair" ? "pair5" : "stack5"}>
              {[prev, v].map((x, i) => {
                const [left, top, width, height] =
                  [
                    i ? [48.0, 32.1, 9.2, 23.4] : [20.8, 29.1, 4.4, 26.0],
                    [19.7, 29.1, 2.6, 31.8],
                    [8.8, 33.3, 12.3, 41.0],
                  ][step] || [];
                return mode === (i ? "Before" : "After") ? null : (
                  <section key={x.id}>
                    <div className="frame5">
                      {kit ? (
                        <Photo src={x.image} alt={x.label} className="wide5" />
                      ) : (
                        <Sheet drawing={d} version={x} />
                      )}
                      {plan && (
                        <i
                          style={{
                            left: left + "%",
                            top: top + "%",
                            width: width + "%",
                            height: height + "%",
                          }}
                        />
                      )}
                    </div>
                    <h3>
                      {x.label} · {formatDay(x.uploadedAt)}
                    </h3>
                    <p>{x.note}</p>
                  </section>
                );
              })}
            </div>
            <p aria-live="polite" className="note5">
              {step + 1} / {steps.length} · {steps[step]}
            </p>
            {steps.length > 1 && (
              <div className="between">
                <button className="btn" disabled={!step} onClick={() => set(step - 1)}>
                  Back
                </button>
                <button
                  className="btn primary"
                  onClick={() => (step === steps.length - 1 ? show(false) : set(step + 1))}
                >
                  {step === steps.length - 1 ? "Done" : "Next change"}
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
