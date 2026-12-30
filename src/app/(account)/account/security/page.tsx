import Link from "next/link";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";

import { requireRole } from "@/lib/auth-guard";
import { ChangePasswordForm } from "./change-password-form";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function AccountSecurityPage() {
  await requireRole("CUSTOMER");

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Button
          nativeButton={false}
          render={<Link href="/account" />}
          variant="ghost"
          className="-ml-3 mb-4"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Akun Saya
        </Button>

        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
          ACCOUNT SECURITY
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Keamanan Akun
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Kelola keamanan akun WEARLY dengan memperbarui password secara berkala.
        </p>
      </div>

      <Card className="shadow-none">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-muted">
              <LockKeyhole className="size-5" />
            </div>

            <div>
              <CardTitle>Ganti Password</CardTitle>
              <CardDescription>
                Masukkan password saat ini untuk membuat password baru.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="mb-6 flex gap-3 rounded-lg border bg-muted/30 p-4">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-muted-foreground" />

            <p className="text-sm text-muted-foreground">
              Jangan bagikan password kepada siapa pun. Gunakan kombinasi
              password yang unik untuk menjaga keamanan akun.
            </p>
          </div>

          <ChangePasswordForm />
        </CardContent>
      </Card>
    </main>
  );
}
