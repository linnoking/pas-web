import type { ReactNode } from "react";
import AppShell from "@/components/shell/AppShell";
import "@/components/shell/shell.css";
import "@/components/states/states.css";
import "@/components/pages/pages.css";

export default function AppLayout({ children }: { children: ReactNode }) {
  // Demo shell for the panel routes. Account/auth wiring arrives with the API.
  return <AppShell>{children}</AppShell>;
}
