import { createFileRoute } from "@tanstack/react-router";
import { Rooms } from "@/components/ledger/spaces";
export const Route = createFileRoute("/rooms")({ component: Rooms });
