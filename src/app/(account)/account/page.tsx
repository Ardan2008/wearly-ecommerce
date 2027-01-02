import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Heart,
  MapPin,
  Package,
  UserRound,
  ShoppingBag,
  CalendarDays,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

import { Badge } from "@/components/ui/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const accountMenus = [
  {
    title: "My Profile",
    description: "View and manage your personal account information.",
    href: "/account/profile",
    icon: UserRound,
  },
  {
    title: "My Orders",
    description: "View your order status and history.",
    href: "/account/orders",
    icon: Package,
  },
  {
    title: "Notifications",
    description: "View the latest updates about your orders and account.",
    href: "/account/notifications",
    icon: Bell,
  },
  {
    title: "My Wishlist",
    description: "View products you have saved for later.",
    href: "/account/wishlist",
    icon: Heart,
  },
  {
    title: "Shipping Addresses",
    description: "Manage your order shipping addresses.",
    href: "/account/addresses",
    icon: MapPin,
  },
  {
    title: "Account Security",
    description: "Manage your password to keep your account secure.",
    href: "/account/security",
    icon: ShieldCheck,
  },
];

export default async function AccountPage() {
  const session = await requireRole("CUSTOMER");

  const user = await prisma.user.findUnique({
    where: {
      id: BigInt(session.user.id),
    },
    select: {
      name: true,
      email: true,
      phone: true,
      createdAt: true,
      customerProfile: {
        select: {
          gender: true,
          birthDate: true,
          profileImage: true,
        },
      },
      _count: {
        select: {
          orders: true,
          addresses: true,
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(user.createdAt);

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <section className="mb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
              CUSTOMER ACCOUNT
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              My Account
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Welcome back, {user.name}. Manage your account and
              shopping activity at WEARLY.
            </p>
          </div>

          <Badge variant="secondary" className="w-fit">
            Customer
          </Badge>
        </div>
      </section>

      {/* Profile Summary */}
      <Card className="mb-8 shadow-none">
        <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="size-14 shrink-0">
              <AvatarImage
                src={user.customerProfile?.profileImage ?? undefined}
                alt={`Profile photo ${user.name}`}
              />
              <AvatarFallback className="text-lg font-semibold">
                {user.name.trim().charAt(0).toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">
                {user.name}
              </h2>

              <div className="mt-1 flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:items-center sm:gap-4">
                <span className="flex items-center gap-1.5">
                  <Mail className="size-3.5" />
                  <span className="truncate">{user.email}</span>
                </span>

                {user.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="size-3.5" />
                    {user.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Button
            nativeButton={false}
            render={<Link href="/account/profile" />}
            variant="outline"
            className="w-full shrink-0 sm:w-auto"
          >
            Manage Profile
            <ArrowRight className="size-4" />
          </Button>
        </CardContent>
      </Card>

      {/* Account Statistics */}
      <section className="mb-10 grid gap-4 sm:grid-cols-2">
        <Card className="shadow-none">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
              <ShoppingBag className="size-5" />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Total Orders
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {user._count.orders}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
              <MapPin className="size-5" />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Saved Addresses
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {user._count.addresses}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Account Navigation */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Account Settings</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Access your WEARLY account information and settings.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accountMenus.map((menu) => {
            const Icon = menu.icon;

            return (
              <Link
                key={menu.href}
                href={menu.href}
                className="group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
              >
                <Card className="h-full shadow-none transition-all group-hover:-translate-y-1 group-hover:border-foreground/30 group-hover:shadow-sm">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
                        <Icon className="size-5" />
                      </div>

                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground" />
                    </div>

                    <CardTitle className="pt-3 text-base">
                      {menu.title}
                    </CardTitle>

                    <CardDescription className="leading-6">
                      {menu.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Account Information */}
      <div className="mt-10 flex flex-col gap-2 border-t pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2">
          <CalendarDays className="size-3.5" />
          Member since {formattedDate}
        </span>

        <span>WEARLY Customer Account</span>
      </div>
    </main>
  );
}
