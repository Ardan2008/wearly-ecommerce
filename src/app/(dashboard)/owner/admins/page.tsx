import Link from "next/link";
import { Eye, Plus, Users } from "lucide-react";

import { prisma } from "@/lib/prisma";
import AdminResetPasswordButton from "./admin-reset-password-button";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default async function AdminManagementPage() {
  const admins = await prisma.user.findMany({
    where: {
      role: {
        name: "ADMIN",
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const activeAdmins = admins.filter(
    (admin) => admin.status === "ACTIVE",
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Manajemen Admin
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola akun Admin yang memiliki akses ke dashboard WEARLY.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link href="/owner/admins/new" />}
        >
          <Plus className="size-4" />
          Tambah Admin
        </Button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Total Admin</p>
              <p className="text-3xl font-semibold tracking-tight tabular-nums">
                {admins.length}
              </p>
            </div>

            <div className="flex size-11 items-center justify-center rounded-lg bg-muted">
              <Users className="size-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Admin Aktif</p>
              <p className="text-3xl font-semibold tracking-tight tabular-nums">
                {activeAdmins}
              </p>
            </div>

            <div className="flex size-11 items-center justify-center rounded-lg bg-muted">
              <Users className="size-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Admin List */}
      <Card className="gap-0 py-0">
        <CardHeader className="border-b px-5 py-4">
          <CardTitle>Daftar Admin</CardTitle>
          <CardDescription>
            Seluruh akun yang memiliki role Admin.
          </CardDescription>
        </CardHeader>

        {admins.length === 0 ? (
          <CardContent className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
              <Users className="size-6 text-muted-foreground" />
            </div>

            <h3 className="font-medium">Belum ada Admin</h3>

            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Tambahkan akun Admin pertama untuk mulai mengelola operasional
              WEARLY.
            </p>

            <Button
              className="mt-5"
              nativeButton={false}
              render={<Link href="/owner/admins/new" />}
            >
              <Plus className="size-4" />
              Tambah Admin
            </Button>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-5">Admin</TableHead>
                  <TableHead>Nomor Telepon</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tanggal Dibuat</TableHead>
                  <TableHead className="px-5 text-center">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {admins.map((admin) => (
                  <TableRow key={admin.id.toString()}>
                    <TableCell className="px-5">
                      <div className="space-y-1">
                        <p className="font-medium text-foreground">
                          {admin.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {admin.email}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      {admin.phone || "—"}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          admin.status === "ACTIVE"
                            ? "default"
                            : admin.status === "INACTIVE"
                              ? "secondary"
                              : "destructive"
                        }
                      >
                        {admin.status === "ACTIVE"
                          ? "Aktif"
                          : admin.status === "INACTIVE"
                            ? "Nonaktif"
                            : "Ditangguhkan"}
                      </Badge>
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {admin.createdAt.toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>

                    <TableCell className="px-5">
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          nativeButton={false}
                          render={
                            <Link href={`/owner/admins/${admin.id}`} />
                          }
                          title="Lihat Detail"
                          aria-label={`Lihat detail Admin ${admin.name}`}
                        >
                          <Eye className="size-4" />
                        </Button>

                        <AdminResetPasswordButton
                          adminId={admin.id.toString()}
                          adminName={admin.name}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
