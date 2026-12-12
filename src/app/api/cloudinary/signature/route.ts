import { NextResponse } from "next/server";
import { cloudinary } from "@/lib/cloudinary";
import { requireAnyRole } from "@/lib/auth-guard";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { role } = await requireAnyRole([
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
        { status: 500 }
      );
    }

    const type = new URL(request.url).searchParams.get("type");

    let folder: string;
    let allowedFormats: string;

    if (type === "payment-proof" && role === "CUSTOMER") {
      folder = "wearly/payment-proofs";
      allowedFormats = "jpg,jpeg,png,webp";
    } else if (type === "product" && (role === "OWNER" || role === "ADMIN")) {
      folder = "wearly/products";
      allowedFormats = "jpg,jpeg,png,webp";
    } else {
      return NextResponse.json(
        { message: "Jenis upload tidak diizinkan." },
        { status: 403 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);

    const signature = cloudinary.utils.api_sign_request(
      {
        timestamp,
        folder,
        allowed_formats: allowedFormats,
      },
      apiSecret
    );

    return NextResponse.json({
      timestamp,
      folder,
      signature,
      cloudName,
      apiKey,
      allowedFormats,
    });
  } catch (error) {
    console.error("Cloudinary signature error:", error);

    return NextResponse.json(
      { message: "Gagal membuat upload signature." },
      { status: 500 }
    );
  }
}
