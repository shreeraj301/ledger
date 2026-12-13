import {message,useControlHints} from "./controls"
import {restore} from "./assets";
import { useEffect, useState } from "react";
import { useLedger } from "@/lib/ledger/store";

export function useLedgerReady() {
  useControlHints()
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // The store skips hydration so the server render matches; load what this browser saved once we are on the client.
    void Promise.resolve(useLedger.persist.rehydrate()).then(restore).catch(()=>message("Some local drawings could not be restored.")).finally(()=>setReady(true));
    // A client answering in another tab writes the same record; pick it up so the studio tab shows it without a reload.
    const onStorage = (event: StorageEvent) => {
      if (event.key === useLedger.persist.getOptions().name) void Promise.resolve(useLedger.persist.rehydrate()).then(restore).then(()=>useLedger.persist.rehydrate());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return ready;
}

export function BootMark() {
  return (
    <div className="min-h-screen bg-canvas px-6 pt-8 text-ink">
      <p className="font-display text-2xl leading-none tracking-tight">Ledger</p>
    </div>
  );
}
