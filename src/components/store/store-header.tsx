import Link from "next/link";
import Image from "next/image";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  UserRound,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NotificationBell } from "@/components/store/notification-bell";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type StoreHeaderProps = {
  name?: string;
};

const navigation = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products" },
  { label: "Vouchers", href: "/vouchers" },
  { label: "My Account", href: "/account" },
];

async function handleSignOut() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

export async function StoreHeader({
  name: fallbackName,
}: StoreHeaderProps) {
  const session = await auth();

  const name = session?.user?.name ?? fallbackName;
  const userId = session?.user?.id;

  let cartCount = 0;
  let profileImage: string | null = null;
  let unreadNotificationCount = 0;

  let recentNotifications: {
    id: string;
    title: string;
    message: string;
    type: string;
    referenceType: string | null;
    referenceId: string | null;
    readAt: string | null;
    createdAt: string;
  }[] = [];

  if (userId && /^[1-9]\d*$/.test(userId)) {
    const customerId = BigInt(userId);
    const isCustomer = session?.user?.role === "CUSTOMER";

    const [cart, customerProfile, unreadCount, notifications] =
      await Promise.all([
        prisma.cart.findUnique({
          where: {
            userId: customerId,
          },
          select: {
            items: {
              select: {
                quantity: true,
              },
            },
          },
        }),
        prisma.customerProfile.findUnique({
          where: {
            userId: customerId,
          },
          select: {
            profileImage: true,
          },
        }),
        isCustomer
          ? prisma.notification.count({
              where: {
                userId: customerId,
                readAt: null,
              },
            })
          : Promise.resolve(0),
        isCustomer
          ? prisma.notification.findMany({
              where: {
                userId: customerId,
              },
              orderBy: {
                createdAt: "desc",
              },
              take: 5,
              select: {
                id: true,
                title: true,
                message: true,
                type: true,
                referenceType: true,
                referenceId: true,
                readAt: true,
                createdAt: true,
              },
            })
          : Promise.resolve([]),
      ]);

    cartCount =
      cart?.items.reduce(
        (total, item) => total + item.quantity,
        0,
      ) ?? 0;

    profileImage = customerProfile?.profileImage ?? null;
    unreadNotificationCount = unreadCount;

    recentNotifications = notifications.map((notification) => ({
      id: notification.id.toString(),
      title: notification.title,
      message: notification.message,
      type: notification.type,
      referenceType: notification.referenceType,
      referenceId: notification.referenceId?.toString() ?? null,
      readAt: notification.readAt?.toISOString() ?? null,
      createdAt: notification.createdAt.toISOString(),
    }));
  }

  const firstName = name?.trim().split(/\s+/)[0] || "Customer";
  const initials = name?.trim().charAt(0).toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="WEARLY Home"
        >
          <Image
            src="/favicon.ico"
            alt=""
            width={32}
            height={32}
            className="size-8 object-contain"
          />

          <span className="text-xl font-bold tracking-[0.2em]">
            WEARLY
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Account */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/cart"
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative flex items-center justify-center rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ShoppingCart className="size-5" />

            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          {session?.user?.role === "CUSTOMER" && (
            <NotificationBell
              unreadCount={unreadNotificationCount}
              notifications={recentNotifications}
            />
          )}

          {name ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Account menu"
              >
                <Avatar className="size-9">
                  <AvatarImage
                    src={profileImage ?? undefined}
                    alt={`Profile photo ${name}`}
                  />
                  <AvatarFallback className="text-sm font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                <span className="max-w-24 truncate text-sm font-medium lg:max-w-32">
                  {firstName}
                </span>

                <ChevronDown className="size-4 text-muted-foreground" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex flex-col gap-1 px-2 py-2">
                    <span className="truncate text-sm font-semibold">
                      {name}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                      WEARLY Customer Account
                    </span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  render={<Link href="/account/profile" />}
                >
                  <UserRound />
                  My Profile
                </DropdownMenuItem>

                <DropdownMenuItem
                  render={<Link href="/account/security" />}
                >
                  <ShieldCheck />
                  Account Security
                </DropdownMenuItem>

                <DropdownMenuItem
                  render={<Link href="/account/orders" />}
                >
                  <Package />
                  My Orders
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <form action={handleSignOut}>
                  <DropdownMenuItem
                    nativeButton={true}
                    render={<button type="submit" />}
                    variant="destructive"
                    className="w-full"
                  >
                    <LogOut />
                    Log Out
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              nativeButton={false}
              render={<Link href="/login" />}
              size="sm"
            >
              Sign In
            </Button>
          )}
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open navigation menu"
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>

            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-left tracking-[0.2em]">
                  <Image
                    src="/favicon.ico"
                    alt=""
                    width={24}
                    height={24}
                    className="size-6 object-contain"
                  />
                  WEARLY
                </SheetTitle>

                <SheetDescription className="text-left">
                  WEARLY Store Navigation
                </SheetDescription>
              </SheetHeader>

              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-1 px-4"
              >
                {navigation.map((item) => (
                  <Button
                    key={item.href}
                    nativeButton={false}
                    render={<Link href={item.href} />}
                    variant="ghost"
                    className="w-full justify-start"
                  >
                    {item.label}
                  </Button>
                ))}

                {session?.user?.role === "CUSTOMER" && (
                  <Button
                    nativeButton={false}
                    render={<Link href="/account/notifications" />}
                    variant="ghost"
                    className="w-full justify-start"
                  >
                    <Bell className="size-4" />
                    Notifications
                    {unreadNotificationCount > 0 && (
                      <span className="ml-auto rounded-full bg-foreground px-2 py-0.5 text-xs text-background">
                        {unreadNotificationCount > 99
                          ? "99+"
                          : unreadNotificationCount}
                      </span>
                    )}
                  </Button>
                )}

                <Button
                  nativeButton={false}
                  render={<Link href="/cart" />}
                  variant="ghost"
                  className="w-full justify-start"
                >
                  <ShoppingCart className="size-4" />
                  Shopping Cart
                  {cartCount > 0 && (
                    <span className="ml-auto rounded-full bg-foreground px-2 py-0.5 text-xs text-background">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </Button>

                <div className="my-2 border-t" />

                {name ? (
                  <>
                    <div className="flex items-center gap-3 px-3 py-3">
                      <Avatar className="size-10">
                        <AvatarImage
                          src={profileImage ?? undefined}
                          alt={`Profile photo ${name}`}
                        />
                        <AvatarFallback className="font-semibold">
                          {initials}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Customer Account
                        </p>
                      </div>
                    </div>

                    <Button
                      nativeButton={false}
                      render={<Link href="/account/profile" />}
                      variant="ghost"
                      className="w-full justify-start"
                    >
                      <UserRound className="size-4" />
                      My Profile
                    </Button>

                    <Button
                      nativeButton={false}
                      render={<Link href="/account/security" />}
                      variant="ghost"
                      className="w-full justify-start"
                    >
                      <ShieldCheck className="size-4" />
                      Account Security
                    </Button>

                    <Button
                      nativeButton={false}
                      render={<Link href="/account/orders" />}
                      variant="ghost"
                      className="w-full justify-start"
                    >
                      <Package className="size-4" />
                      My Orders
                    </Button>

                    <form action={handleSignOut}>
                      <Button
                        type="submit"
                        variant="ghost"
                        className="w-full justify-start text-destructive hover:text-destructive"
                      >
                        <LogOut className="size-4" />
                        Log Out
                      </Button>
                    </form>
                  </>
                ) : (
                  <Button
                    nativeButton={false}
                    render={<Link href="/login" />}
                    className="w-full"
                  >
                    Sign In
                  </Button>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
