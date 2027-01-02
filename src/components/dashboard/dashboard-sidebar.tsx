"use client";

import type { ElementType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Package,
  Tags,
  ShoppingBag,
  CreditCard,
  Truck,
  Ticket,
  Star,
  ChartNoAxesCombined,
  Settings,
  Store,
  Boxes,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";

type DashboardRole = "OWNER" | "ADMIN";

type MenuItem = {
  label: string;
  href: string;
  icon: ElementType;
};

const ownerMenus: MenuItem[] = [
  { label: "Dashboard", href: "/owner/dashboard", icon: LayoutDashboard },
  { label: "Admins", href: "/owner/admins", icon: Users },
  { label: "Products", href: "/owner/products", icon: Package },
  { label: "Categories", href: "/owner/categories", icon: Tags },
  { label: "Orders", href: "/owner/orders", icon: ShoppingBag },
  { label: "Payments", href: "/owner/payments", icon: CreditCard },
  { label: "Customers", href: "/owner/customers", icon: Users },
  { label: "Inventory", href: "/owner/inventory", icon: Boxes },
  { label: "Shipments", href: "/owner/shipments", icon: Truck },
  { label: "Vouchers & Promotions", href: "/owner/promotions", icon: Ticket },
  { label: "Reviews", href: "/owner/reviews", icon: Star },
  { label: "Reports", href: "/owner/reports", icon: ChartNoAxesCombined },
  { label: "Settings", href: "/owner/settings", icon: Settings },
];

const adminMenus: MenuItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: Tags },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "Inventory", href: "/admin/inventory", icon: Boxes },
  { label: "Shipments", href: "/admin/shipments", icon: Truck },
  { label: "Vouchers & Promotions", href: "/admin/promotions", icon: Ticket },
  { label: "Reviews", href: "/admin/reviews", icon: Star },
  { label: "Reports", href: "/admin/reports", icon: ChartNoAxesCombined },
];

export function DashboardSidebar({ role }: { role: DashboardRole }) {
  const pathname = usePathname();

  const menus = role === "OWNER" ? ownerMenus : adminMenus;
  const basePath = role === "OWNER" ? "/owner" : "/admin";

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <div className="flex h-12 items-center gap-2 px-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Store className="size-5" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
            <span className="text-base font-bold tracking-widest">
              WEARLY
            </span>
            <span className="text-[10px] text-muted-foreground">
              Management System
            </span>
          </div>

          <span className="rounded-md border px-2 py-1 text-[10px] font-semibold group-data-[collapsible=icon]:hidden">
            {role}
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {menus.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== `${basePath}/dashboard` &&
                    pathname.startsWith(`${item.href}/`));

                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      render={<Link href={item.href} />}
                      isActive={active}
                      tooltip={item.label}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="px-2 py-2 group-data-[collapsible=icon]:hidden">
          <p className="text-xs font-medium text-sidebar-foreground">
            WEARLY Management
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Dashboard {role}
          </p>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
