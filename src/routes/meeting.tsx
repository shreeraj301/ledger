import { createFileRoute } from "@tanstack/react-router";
import { Meeting } from "@/components/ledger/practice";

export const Route = createFileRoute("/meeting")({
  component: Meeting,
});
