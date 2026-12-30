import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { cloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { requireAnyRole } from "@/lib/auth-guard";

export const runtime = "nodejs";

const ALLOWED_FORMATS = "jpg,jpeg,png,webp";

export async function GET(request: Request) {
  try {
    const { session, role } = await requireAnyRole([
      "OWNER",
      "ADMIN",
      "CUSTOMER",
    ]);

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { message: "Konfigurasi Cloudinary belum lengkap." },
        { status: 500 },
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    const timestamp = Math.floor(Date.now() / 1000);

    let folder: string;
    let publicId: string | undefined;

    if (type === "product" && (role === "OWNER" || role === "ADMIN")) {
      folder = "wearly/products";
    } else if (type === "profile" && role === "CUSTOMER") {
      const customerId = session.user.id;

      if (!/^[1-9]\d*$/.test(customerId)) {
        return NextResponse.json(
          { message: "Data akun tidak valid." },
          { status: 400 },
        );
      }

      const customer = await prisma.user.findFirst({
        where: {
          id: BigInt(customerId),
          role: {
            name: "CUSTOMER",
          },
          status: "ACTIVE",
        },
        select: {
          id: true,
        },
      });

      if (!customer) {
        return NextResponse.json(
          { message: "Akun customer tidak ditemukan." },
          { status: 404 },
        );
      }

      folder = `wearly/profiles/${customerId}`;
      publicId = `profile-${randomUUID()}`;
    } else if (type === "payment-proof" && role === "CUSTOMER") {
      const orderId = searchParams.get("orderId");
      const customerId = session.user.id;

      if (
        !orderId ||
        !/^[1-9]\d*$/.test(orderId) ||
        !/^[1-9]\d*$/.test(customerId)
      ) {
        return NextResponse.json(
          { message: "Data pesanan tidak valid." },
          { status: 400 },
        );
      }

      const order = await prisma.order.findFirst({
        where: {
          id: BigInt(orderId),
          userId: BigInt(customerId),
        },
        include: {
          payments: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
        },
      });

      if (!order) {
        return NextResponse.json(
          { message: "Pesanan tidak ditemukan." },
          { status: 404 },
        );
      }

      if (
        order.status !== "PENDING_PAYMENT" ||
        order.paymentDeadline <= new Date()
      ) {
        return NextResponse.json(
          { message: "Pesanan tidak dapat menerima pembayaran." },
          { status: 409 },
        );
      }

      const latestPayment = order.payments[0];

      if (
        latestPayment &&
        latestPayment.status !== "UNPAID" &&
        latestPayment.status !== "REJECTED"
      ) {
        return NextResponse.json(
          { message: "Bukti pembayaran tidak dapat diunggah saat ini." },
          { status: 409 },
        );
      }

      folder = `wearly/payment-proofs/${customerId}/${orderId}`;
      publicId = `proof-${randomUUID()}`;
    } else {
      return NextResponse.json(
        { message: "Jenis upload tidak diizinkan." },
        { status: 403 },
      );
    }

    const signatureParams: Record<string, string | number> = {
      timestamp,
      folder,
      allowed_formats: ALLOWED_FORMATS,
    };

    if (publicId) {
      signatureParams.public_id = publicId;
    }

    const signature = cloudinary.utils.api_sign_request(
      signatureParams,
      apiSecret,
    );

    return NextResponse.json({
      timestamp,
      folder,
      signature,
      cloudName,
      apiKey,
      allowedFormats: ALLOWED_FORMATS,
      ...(publicId ? { publicId } : {}),
    });
  } catch (error) {
    console.error("Cloudinary signature error:", error);

    return NextResponse.json(
      { message: "Gagal membuat upload signature." },
      { status: 500 },
    );
  }
}
