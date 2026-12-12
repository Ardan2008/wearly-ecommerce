import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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
    <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <Button
          nativeButton={false}
          render={<Link href="/account" />}
          variant="ghost"
          size="sm"
          className="-ml-3 mb-4"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Akun Saya
        </Button>

        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
            <UserRound className="size-5" />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Profil Saya
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Kelola informasi pribadi akun WEARLY.
            </p>
          </div>
        </div>
      </div>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Informasi Pribadi</CardTitle>
          <CardDescription>
            Pastikan informasi akunmu selalu terbaru.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <ProfileForm
            initialData={{
              name: user.name,
              email: user.email,
              phone: user.phone ?? "",
              gender: user.customerProfile?.gender ?? "",
              birthDate,
            }}
          />
        </CardContent>
      </Card>
    </main>
  );
}
