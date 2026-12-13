import { createFileRoute } from "@tanstack/react-router";
import { Reviews } from "@/components/ledger/practice";

export const Route = createFileRoute("/reviews")({
  component: Reviews,
});
