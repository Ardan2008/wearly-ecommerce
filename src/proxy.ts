import { auth } from "@/auth";
import { NextResponse } from "next/server";

const roleHome = {
  OWNER: "/owner/dashboard",
  ADMIN: "/admin/dashboard",
  CUSTOMER: "/account",
} as const;

const changePasswordPath = "/change-password";

export const proxy = auth((request) => {
  const { pathname } = request.nextUrl;
  const session = request.auth;

  const isOwnerRoute = pathname.startsWith("/owner");
  const isAdminRoute = pathname.startsWith("/admin");
  const isCustomerRoute = pathname.startsWith("/account");
  const isLoginPage = pathname === "/login";
  const isChangePasswordPage = pathname === changePasswordPath;

  if (!session?.user) {
    if (
      isOwnerRoute ||
      isAdminRoute ||
      isCustomerRoute ||
      isChangePasswordPage
    ) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
  }

  const role = session.user.role;
  const isAccountActive = session.user.isAccountActive;
  const mustChangePassword = session.user.mustChangePassword;

  // Tolak akun yang tidak aktif atau ditangguhkan.
  if (!isAccountActive) {
    if (isLoginPage) {
      return NextResponse.next();
    }

    return NextResponse.redirect(
      new URL("/login?reason=account-inactive", request.url),
    );
  }

  // Batasi halaman login untuk pengguna yang sudah masuk.
  if (isLoginPage) {
    if (role === "ADMIN" && mustChangePassword) {
      return NextResponse.redirect(new URL(changePasswordPath, request.url));
    }

    return NextResponse.redirect(new URL(roleHome[role], request.url));
  }

  // Admin wajib mengganti password sebelum mengakses dashboard.
  if (role === "ADMIN" && mustChangePassword) {
    if (!isChangePasswordPage) {
      return NextResponse.redirect(new URL(changePasswordPath, request.url));
    }

    return NextResponse.next();
  }

  // Halaman ganti password hanya untuk Admin.
  if (isChangePasswordPage) {
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL(roleHome[role], request.url));
    }

    return NextResponse.redirect(new URL(roleHome.ADMIN, request.url));
  }

  // Pembatasan akses berdasarkan role.
  if (isOwnerRoute && role !== "OWNER") {
    return NextResponse.redirect(new URL(roleHome[role], request.url));
  }

  if (isAdminRoute && role !== "ADMIN") {
    return NextResponse.redirect(new URL(roleHome[role], request.url));
  }

  if (isCustomerRoute && role !== "CUSTOMER") {
    return NextResponse.redirect(new URL(roleHome[role], request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/login",
    "/change-password",
    "/owner/:path*",
    "/admin/:path*",
    "/account/:path*",
  ],
};
