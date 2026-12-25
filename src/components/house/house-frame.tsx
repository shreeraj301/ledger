import { useState, type ReactNode } from "react";
import { SkipLink } from "@/components/ledger/primitives";
import { placeOf } from "@/lib/house/places";
import type { Show } from "@/lib/house/engine";
import type { ApprovalRequest } from "@/lib/ledger/types";
import { useProjectData } from "@/lib/ledger/use-project";
import { HouseView } from "./house-view";
import { CompareSwitch } from "./house-page";

/** The client's page when the decision has a place in the house: the change stays in view while she answers. */
export function HouseFrame({
  req,
  header,
  children,
}: {
  req: ApprovalRequest;
  header: ReactNode;
  children: ReactNode;
}) {
  const place = placeOf(req)!;
  const settled = useProjectData(req.projectId).requests.flatMap(
    (r) => (r.status === "approved" && placeOf(r)) || [],
  );
  const [picked, pick] = useState<Show | null>(null);
  const show = picked ?? (req.status === "approved" ? "next" : "both");
  return (
    <>
      <SkipLink />
      <div className="clientHouse">
        {header}
        <div className="clientStage">
          <HouseView place={place} show={show} settled={settled} panel=".clientPanel">
            <CompareSwitch place={place} show={show} set={pick} />
          </HouseView>
        </div>
        <main className="client clientPanel" id="content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </>
  );
}
