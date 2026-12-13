import { createFileRoute } from "@tanstack/react-router";
import { Studio } from "@/components/ledger/practice";

export const Route = createFileRoute("/")({
  component: Studio,
});
