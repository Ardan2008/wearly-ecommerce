import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Footprints,
  Shirt,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { HomeVoucherBanner } from "@/components/vouchers/home-voucher-banner";

const categories = [
  {
    number: "01",
    title: "Pakaian",
    description: "Temukan gaya yang mencerminkan dirimu.",
    icon: Shirt,
  },
  {
    number: "02",
    title: "Sepatu & Sandal",
    description: "Lengkapi penampilan dari atas hingga bawah.",
    icon: Footprints,
  },
  {
    number: "03",
    title: "Aksesori",
    description: "Detail kecil untuk gaya yang lebih berkarakter.",
    icon: Sparkles,
  },
];

export default function Home() {
  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#171717] text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[500px] rounded-full bg-lime-300/10 blur-[100px]" />

        <div className="relative mx-auto grid min-h-[600px] max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="max-w-xl">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2">
              <span className="size-2 rounded-full bg-lime-300" />
              <span className="text-xs font-medium tracking-wider text-white/75">
                DISCOVER YOUR STYLE
              </span>
            </div>

            <h1 className="text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Style that
              <br />
              speaks
              <br />
              <span className="text-lime-300">for you.</span>
            </h1>

            <p className="mt-7 max-w-md text-sm leading-7 text-white/60 sm:text-base">
              Temukan pilihan fashion untuk setiap momen. Ekspresikan
              gayamu dengan koleksi pakaian, sepatu, sandal, dan aksesori
              dari WEARLY.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button
                nativeButton={false}
                render={<Link href="/products" />}
                className="h-12 rounded-full bg-lime-300 px-7 font-semibold text-neutral-950 hover:bg-lime-200"
              >
                Mulai Belanja
                <ArrowRight className="size-4" />
              </Button>

              <Button
                nativeButton={false}
                render={<a href="#categories" />}
                variant="outline"
                className="h-12 rounded-full border-white/25 bg-transparent px-7 text-white hover:bg-white/10 hover:text-white"
              >
                Jelajahi Kategori
              </Button>
            </div>

            <div className="mt-16 flex items-center gap-3 text-xs text-white/40">
              <ArrowDown className="size-4" />
              <span className="tracking-widest">
                SCROLL TO EXPLORE
              </span>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative mx-auto flex aspect-[4/5] w-full max-w-md items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-neutral-700 via-neutral-800 to-neutral-950">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(190,242,100,0.16),transparent_45%)]" />

            <div className="relative flex flex-col items-center text-center">
              <div className="mb-6 flex size-24 items-center justify-center rounded-3xl border border-white/10 bg-white/5 backdrop-blur-sm">
                <ShoppingBag className="size-12 text-lime-300" />
              </div>

              <p className="text-5xl font-black tracking-[0.18em] sm:text-6xl">
                WEARLY
              </p>

              <p className="mt-4 text-xs tracking-[0.35em] text-white/50">
                FASHION FOR EVERY GENERATION
              </p>

              <div className="mt-10 h-px w-24 bg-lime-300/60" />

              <p className="mt-5 text-sm text-white/50">
                Find your style. Wear your story.
              </p>
            </div>

            <div className="absolute bottom-5 left-5 rounded-full border border-white/10 bg-black/20 px-4 py-2 text-xs text-white/60 backdrop-blur">
              YOUR STYLE, YOUR WAY
            </div>
          </div>
        </div>
      </section>

      {/* Introduction */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-muted-foreground">
              ABOUT WEARLY
            </p>

            <h2 className="mt-4 max-w-lg text-3xl font-bold tracking-tight sm:text-4xl">
              Fashion is more than what you wear.
            </h2>
          </div>

          <p className="max-w-lg text-sm leading-7 text-muted-foreground md:justify-self-end">
            WEARLY hadir sebagai tempat untuk menemukan berbagai
            kebutuhan fashion dalam satu toko. Pilih produk yang sesuai
            dengan kebutuhan dan karakter gayamu.
          </p>
        </div>
      </section>

      <HomeVoucherBanner />

      {/* Categories */}
      <section
        id="categories"
        className="border-y bg-muted/30"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.25em] text-muted-foreground">
                EXPLORE COLLECTIONS
              </p>

              <h2 className="mt-3 text-3xl font-bold tracking-tight">
                Temukan kategorimu.
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Berbagai pilihan untuk melengkapi penampilanmu.
              </p>
            </div>

            <Button
              nativeButton={false}
              render={<Link href="/products" />}
              variant="outline"
              className="w-fit"
            >
              Lihat Semua Produk
              <ArrowRight className="size-4" />
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {categories.map((category) => {
              const Icon = category.icon;

              return (
                <Link
                  key={category.number}
                  href="/products"
                  className="group rounded-2xl border bg-background p-7 transition-all hover:-translate-y-1 hover:border-foreground/30 hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex size-12 items-center justify-center rounded-xl bg-muted transition-colors group-hover:bg-lime-200">
                      <Icon className="size-5 text-foreground" />
                    </div>

                    <span className="text-xs font-medium text-muted-foreground">
                      {category.number}
                    </span>
                  </div>

                  <h3 className="mt-12 text-xl font-semibold tracking-tight">
                    {category.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {category.description}
                  </p>

                  <div className="mt-7 flex items-center gap-2 text-sm font-medium">
                    Jelajahi
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-lime-300 px-6 py-14 text-neutral-950 sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border-[40px] border-black/5" />

          <div className="relative max-w-2xl">
            <p className="text-xs font-bold tracking-[0.25em] text-neutral-700">
              YOUR NEXT LOOK STARTS HERE
            </p>

            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Ready to find your style?
            </h2>

            <p className="mt-4 max-w-lg text-sm leading-7 text-neutral-700">
              Jelajahi pilihan fashion WEARLY dan temukan produk yang
              cocok untuk melengkapi gayamu.
            </p>

            <Button
              nativeButton={false}
              render={<Link href="/products" />}
              className="mt-8 h-12 rounded-full bg-neutral-950 px-7 text-white hover:bg-neutral-800"
            >
              Jelajahi Produk
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
