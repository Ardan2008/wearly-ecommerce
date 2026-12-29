import Link from "next/link";
import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import Image from "next/image";
import {
  LogOut,
  Menu,
  ShoppingCart,
} from "lucide-react";

import { Button } from "@/components/ui/button";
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
  { label: "Beranda", href: "/" },
  { label: "Produk", href: "/products" },
  { label: "Vouchers", href: "/vouchers" },
  { label: "Akun Saya", href: "/account" },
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
  let cartCount = 0;

  if (
    session?.user?.id &&
    /^[1-9]\d*$/.test(session.user.id)
  ) {
    const cart = await prisma.cart.findUnique({
      where: {
        userId: BigInt(session.user.id),
      },
      select: {
        items: {
          select: {
            quantity: true,
          },
        },
      },
    });

    cartCount =
      cart?.items.reduce(
        (total, item) => total + item.quantity,
        0
      ) ?? 0;
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="WEARLY Beranda"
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
          aria-label="Navigasi utama"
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
        <div className="hidden items-center gap-4 md:flex">
          <Link
            href="/cart"
            aria-label={`Keranjang belanja, ${cartCount} item`}
            className="relative flex items-center justify-center rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ShoppingCart className="size-5" />

            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>

          {name ? (
            <>
              <span className="max-w-40 truncate text-sm font-medium">
                {name}
              </span>

              <form action={handleSignOut}>
                <Button type="submit" variant="outline" size="sm">
                  <LogOut className="size-4" />
                  Keluar
                </Button>
              </form>
            </>
          ) : (
            <Button
              nativeButton={false}
              render={<Link href="/login" />}
              size="sm"
            >
              Masuk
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
                  aria-label="Buka menu navigasi"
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
                  Navigasi toko WEARLY
                </SheetDescription>
              </SheetHeader>

              <nav
                aria-label="Navigasi mobile"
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

                <Button
                  nativeButton={false}
                  render={<Link href="/cart" />}
                  variant="ghost"
                  className="w-full justify-start"
                >
                  <ShoppingCart className="size-4" />
                  Keranjang
                  {cartCount > 0 && (
                    <span className="ml-auto rounded-full bg-foreground px-2 py-0.5 text-xs text-background">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </Button>

                <div className="my-2 border-t" />

                {name ? (
                  <>
                    <p className="truncate px-3 py-2 text-sm font-medium text-muted-foreground">
                      {name}
                    </p>

                    <form action={handleSignOut}>
                      <Button
                        type="submit"
                        variant="ghost"
                        className="w-full justify-start"
                      >
                        <LogOut className="size-4" />
                        Keluar
                      </Button>
                    </form>
                  </>
                ) : (
                  <Button
                    nativeButton={false}
                    render={<Link href="/login" />}
                    className="w-full"
                  >
                    Masuk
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