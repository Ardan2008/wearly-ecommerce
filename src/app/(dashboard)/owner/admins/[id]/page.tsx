import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, ShieldAlert, UserRound } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { AdminStatusButton } from "./admin-status-button";
import { DeleteAdminButton } from "./delete-admin-button";
import AdminResetPasswordButton from "../admin-reset-password-button";

type AdminDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminDetailPage({
  params,
}: AdminDetailPageProps) {
  await requireRole("OWNER");

  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id)) {
    notFound();
  }

  const admin = await prisma.user.findFirst({
    where: {
      id: BigInt(id),
      role: { name: "ADMIN" },
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!admin) {
    notFound();
  }

  const dateFormatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const statusLabel =
    admin.status === "ACTIVE"
      ? "Aktif"
      : admin.status === "INACTIVE"
        ? "Nonaktif"
        : "Ditangguhkan";

  const statusVariant =
    admin.status === "ACTIVE"
      ? "default"
      : admin.status === "INACTIVE"
        ? "secondary"
        : "destructive";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Page Header */}
      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/owner/admins" />}
          className="-ml-2 text-muted-foreground"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Daftar Admin
        </Button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Detail Admin
            </h1>
            <p className="text-sm text-muted-foreground">
              Informasi lengkap akun Admin WEARLY.
            </p>
          </div>

          <Button
            nativeButton={false}
            render={<Link href={`/owner/admins/${id}/edit`} />}
          >
            <Pencil className="size-4" />
            Edit Admin
          </Button>
        </div>
      </div>

      {/* Admin Information */}
      <Card className="gap-0 py-0">
        <CardHeader className="border-b px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted">
              <UserRound className="size-5 text-muted-foreground" />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <CardTitle className="truncate">{admin.name}</CardTitle>
              <CardDescription>
                Administrator WEARLY
              </CardDescription>
            </div>

            <Badge variant={statusVariant}>
              {statusLabel}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="divide-y p-0">
          <DetailRow label="ID Admin" value={admin.id.toString()} />
          <DetailRow label="Nama Lengkap" value={admin.name} />
          <DetailRow label="Email" value={admin.email} />
          <DetailRow
            label="Nomor Telepon"
            value={admin.phone || "Belum diisi"}
          />
          <DetailRow label="Status Akun" value={statusLabel} />
          <DetailRow
            label="Tanggal Dibuat"
            value={dateFormatter.format(admin.createdAt)}
          />
          <DetailRow
            label="Terakhir Diperbarui"
            value={dateFormatter.format(admin.updatedAt)}
          />
        </CardContent>
      </Card>

      {/* Account Management */}
      <Card>
        <CardHeader>
          <CardTitle>Pengelolaan Akun</CardTitle>
          <CardDescription>
            Atur akses Admin ke dashboard WEARLY dan kelola keamanan
            akunnya.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-wrap items-center gap-3">
          <AdminStatusButton
            adminId={admin.id.toString()}
            status={admin.status}
          />

          <AdminResetPasswordButton
            adminId={admin.id.toString()}
            adminName={admin.name}
            variant="full"
          />
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/30">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldAlert className="size-5 text-destructive" />
            <CardTitle className="text-destructive">
              Zona Berbahaya
            </CardTitle>
          </div>

          <CardDescription>
            Hapus akun Admin secara permanen jika akun belum memiliki
            data atau riwayat aktivitas.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <DeleteAdminButton
            adminId={admin.id.toString()}
            adminName={admin.name}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="grid gap-1 px-5 py-4 sm:grid-cols-[180px_1fr] sm:gap-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="wrap-break-word text-sm font-medium text-foreground">
        {value}
      </p>
    </div>
  );
}
