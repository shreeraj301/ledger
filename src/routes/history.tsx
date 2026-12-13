import { createFileRoute } from "@tanstack/react-router";
import { Rewind } from "@/components/ledger/practice";

export const Route = createFileRoute("/history")({
  component: Rewind,
});
