import { createFileRoute } from "@tanstack/react-router";
import { Materials } from "@/components/ledger/spaces";
export const Route = createFileRoute("/materials")({ component: Materials });
