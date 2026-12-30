import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const session = await requireRole("CUSTOMER");

  const user = await prisma.user.findUnique({
    where: {
      id: BigInt(session.user.id),
    },
    select: {
      name: true,
      email: true,
      phone: true,
      customerProfile: {
        select: {
          gender: true,
          profileImage: true,
          birthDate: true,
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  const birthDate = user.customerProfile?.birthDate
    ? new Date(user.customerProfile.birthDate).toISOString().slice(0, 10)
    : "";

  return (
    <main className="min-h-[calc(100vh-4rem)]">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Button
          nativeButton={false}
          render={<Link href="/account" />}
          variant="ghost"
          size="sm"
          className="-ml-3 mb-8 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Akun Saya
        </Button>

        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <UserRound className="size-4" />
              Account Settings
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Profil Saya
              </h1>

              <p className="max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
                Kelola informasi pribadi dan identitas akunmu untuk
                pengalaman berbelanja yang lebih personal di WEARLY.
              </p>
            </div>
          </div>
        </div>

        <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
          <CardHeader className="border-b bg-muted/20 px-5 py-5 sm:px-7">
            <CardTitle className="text-base font-semibold">
              Informasi Pribadi
            </CardTitle>

            <CardDescription className="leading-relaxed">
              Informasi ini digunakan untuk kebutuhan akun dan aktivitas
              belanjamu di WEARLY.
            </CardDescription>
          </CardHeader>

          <CardContent className="px-5 py-6 sm:px-7 sm:py-8">
            <ProfileForm
              initialData={{
                name: user.name,
                profileImage: user.customerProfile?.profileImage ?? "",
                email: user.email,
                phone: user.phone ?? "",
                gender: user.customerProfile?.gender ?? "",
                birthDate,
              }}
            />
          </CardContent>
        </Card>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          WEARLY Account · Personal Information
        </p>
      </div>
    </main>
  );
}
