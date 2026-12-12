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
  { label: "Admin", href: "/owner/admins", icon: Users },
  { label: "Produk", href: "/owner/products", icon: Package },
  { label: "Kategori", href: "/owner/categories", icon: Tags },
  { label: "Pesanan", href: "/owner/orders", icon: ShoppingBag },
  { label: "Pembayaran", href: "/owner/payments", icon: CreditCard },
  { label: "Pelanggan", href: "/owner/customers", icon: Users },
  { label: "Stok", href: "/owner/inventory", icon: Boxes },
  { label: "Pengiriman", href: "/owner/shipments", icon: Truck },
  { label: "Voucher & Promosi", href: "/owner/promotions", icon: Ticket },
  { label: "Ulasan", href: "/owner/reviews", icon: Star },
  { label: "Laporan", href: "/owner/reports", icon: ChartNoAxesCombined },
  { label: "Pengaturan", href: "/owner/settings", icon: Settings },
];

const adminMenus: MenuItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Produk", href: "/admin/products", icon: Package },
  { label: "Kategori", href: "/admin/categories", icon: Tags },
  { label: "Pesanan", href: "/admin/orders", icon: ShoppingBag },
  { label: "Pembayaran", href: "/admin/payments", icon: CreditCard },
  { label: "Pelanggan", href: "/admin/customers", icon: Users },
  { label: "Stok", href: "/admin/inventory", icon: Boxes },
  { label: "Pengiriman", href: "/admin/shipments", icon: Truck },
  { label: "Voucher & Promosi", href: "/admin/promotions", icon: Ticket },
  { label: "Ulasan", href: "/admin/reviews", icon: Star },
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
          <SidebarGroupLabel>Menu Utama</SidebarGroupLabel>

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