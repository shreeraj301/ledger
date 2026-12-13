import { createFileRoute } from "@tanstack/react-router";
import { Handover } from "@/components/ledger/book";
export const Route = createFileRoute("/handover")({ component: Handover });
