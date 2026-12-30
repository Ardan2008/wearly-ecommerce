"use client";

import { useRef, useState, type ChangeEvent } from "react";
import Cropper, { type Area } from "react-easy-crop";
import {
  ImagePlus,
  LoaderCircle,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ProfileImageUploaderProps = {
  value: string;
  fallback: string;
  disabled?: boolean;
  onChange: (imageUrl: string) => void;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

async function createCroppedImage(
  imageUrl: string,
  croppedArea: Area,
): Promise<File> {
  const image = new Image();
  image.src = imageUrl;

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Gagal membaca foto."));
  });

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Browser tidak mendukung pemrosesan foto.");
  }

  canvas.width = croppedArea.width;
  canvas.height = croppedArea.height;

  context.drawImage(
    image,
    croppedArea.x,
    croppedArea.y,
    croppedArea.width,
    croppedArea.height,
    0,
    0,
    croppedArea.width,
    croppedArea.height,
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error("Gagal memproses hasil crop foto."));
        }
      },
      "image/jpeg",
      0.92,
    );
  });

  return new File([blob], "profile-photo.jpg", {
    type: "image/jpeg",
  });
}

export function ProfileImageUploader({
  value,
  fallback,
  disabled = false,
  onChange,
}: ProfileImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  const [selectedImage, setSelectedImage] = useState("");
  const [cropOpen, setCropOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);

  async function uploadImage(file: File): Promise<string> {
    const signatureResponse = await fetch(
      "/api/cloudinary/signature?type=profile",
      {
        method: "GET",
      },
    );

    const signatureData = await signatureResponse.json();

    if (!signatureResponse.ok) {
      throw new Error(
        signatureData.message || "Gagal mendapatkan upload signature.",
      );
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("api_key", signatureData.apiKey);
    formData.append("timestamp", String(signatureData.timestamp));
    formData.append("folder", signatureData.folder);
    formData.append("allowed_formats", signatureData.allowedFormats);

    if (signatureData.publicId) {
      formData.append("public_id", signatureData.publicId);
    }

    formData.append("signature", signatureData.signature);

    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      },
    );

    const uploadData = await uploadResponse.json();

    if (!uploadResponse.ok) {
      throw new Error(
        uploadData.error?.message || "Gagal mengunggah foto profil.",
      );
    }

    if (typeof uploadData.secure_url !== "string") {
      throw new Error("URL foto profil tidak valid.");
    }

    return uploadData.secure_url;
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    setError("");

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Format foto harus JPG, PNG, atau WebP.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Ukuran foto maksimal 5 MB.");
      event.target.value = "";
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    setSelectedImage(imageUrl);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedArea(null);
    setCropOpen(true);
  }

  async function handleSaveCrop() {
    if (!selectedImage || !croppedArea || isUploading) return;

    setIsUploading(true);
    setError("");

    try {
      const croppedFile = await createCroppedImage(
        selectedImage,
        croppedArea,
      );

      const imageUrl = await uploadImage(croppedFile);

      onChange(imageUrl);
      setCropOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memproses foto profil.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleCropOpenChange(open: boolean) {
    if (isUploading) return;

    setCropOpen(open);

    if (!open && selectedImage) {
      URL.revokeObjectURL(selectedImage);
      setSelectedImage("");
    }
  }

  function handleRemove() {
    setError("");
    onChange("");
  }

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={!value}
          onClick={() => setPreviewOpen(true)}
          aria-label="Lihat foto profil"
          className="w-fit rounded-full outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
        >
          <Avatar size="lg" className="size-20">
            <AvatarImage src={value || undefined} alt="Foto profil" />
            <AvatarFallback className="text-lg font-semibold">
              {fallback || "U"}
            </AvatarFallback>
          </Avatar>
        </button>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || isUploading}
              onClick={() => inputRef.current?.click()}
            >
              {isUploading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              {isUploading ? "Mengunggah..." : "Ubah Foto"}
            </Button>

            {value && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled || isUploading}
                onClick={handleRemove}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
                Hapus Foto
              </Button>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            JPG, PNG, atau WebP. Maksimal 5 MB.
          </p>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          disabled={disabled || isUploading}
          onChange={handleFileChange}
        />
      </div>

      <Dialog open={cropOpen} onOpenChange={handleCropOpenChange}>
        <DialogContent
          showCloseButton={!isUploading}
          className="max-w-lg gap-5"
        >
          <DialogHeader>
            <DialogTitle>Sesuaikan Foto Profil</DialogTitle>
            <DialogDescription>
              Geser foto dan atur zoom agar posisi foto sesuai keinginanmu.
            </DialogDescription>
          </DialogHeader>

          <div className="relative h-72 overflow-hidden rounded-lg bg-black">
            {selectedImage && (
              <Cropper
                image={selectedImage}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setCroppedArea(pixels)}
              />
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Perbesar foto</span>
              <span className="font-medium tabular-nums">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Minus className="size-4 text-muted-foreground" />

              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                disabled={isUploading}
                className="w-full accent-primary"
                aria-label="Zoom foto profil"
              />

              <Plus className="size-4 text-muted-foreground" />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isUploading}
              onClick={() => handleCropOpenChange(false)}
            >
              Batal
            </Button>

            <Button
              type="button"
              disabled={isUploading || !croppedArea}
              onClick={handleSaveCrop}
            >
              {isUploading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              {isUploading ? "Mengunggah..." : "Simpan Foto"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Foto Profil</DialogTitle>
            <DialogDescription>
              Foto profil akun WEARLY kamu.
            </DialogDescription>
          </DialogHeader>

          {value && (
            <div className="flex max-h-[65vh] items-center justify-center overflow-hidden rounded-lg bg-muted/40 p-3">
              <img
                src={value}
                alt="Preview foto profil"
                className="max-h-[60vh] max-w-full rounded-lg object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
