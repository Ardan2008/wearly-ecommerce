import type { ReactNode } from "react";
import { signOut } from "@/auth";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

import { DashboardSidebar } from "./dashboard-sidebar";

type Props = {
  role: "OWNER" | "ADMIN";
  name: string;
  children: ReactNode;
};

export function DashboardShell({ role, name, children }: Props) {
  return (
    <SidebarProvider defaultOpen>
      <DashboardSidebar role={role} />

      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-4 md:px-6">
          <div className="flex items-center gap-3">
            <SidebarTrigger />

            <div className="hidden h-5 w-px bg-border sm:block" />

            <div>
              <p className="text-sm font-semibold">
                {role === "OWNER" ? "Owner Panel" : "Admin Panel"}
              </p>
              <p className="text-xs text-muted-foreground">
                WEARLY Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{name}</p>
              <p className="text-xs text-muted-foreground">{role}</p>
            </div>

            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Log Out</span>
              </Button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}