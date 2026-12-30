"use client";

import { useState, useTransition, type FormEvent } from "react";
import {
  CalendarDays,
  LoaderCircle,
  Mail,
  Pencil,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
  VenusAndMars,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { updateProfileAction } from "./actions";
import { ProfileImageUploader } from "./profile-image-uploader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ProfileFormProps = {
  initialData: {
    name: string;
    email: string;
    phone: string;
    gender: string;
    birthDate: string;
    profileImage: string;
  };
};

type ProfileValues = {
  name: string;
  phone: string;
  gender: string;
  birthDate: string;
  profileImage: string;
};

export function ProfileForm({ initialData }: ProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);

  const [savedValues, setSavedValues] = useState<ProfileValues>({
    name: initialData.name,
    phone: initialData.phone,
    gender: initialData.gender,
    birthDate: initialData.birthDate,
    profileImage: initialData.profileImage,
  });

  const [formValues, setFormValues] = useState<ProfileValues>({
    ...savedValues,
  });

  function handleChange(field: keyof ProfileValues, value: string) {
    setFormValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handleCancel() {
    setFormValues({ ...savedValues });
    setIsEditing(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isEditing || isPending) return;

    const formData = new FormData();
    formData.set("name", formValues.name);
    formData.set("phone", formValues.phone);
    formData.set("gender", formValues.gender);
    formData.set("birthDate", formValues.birthDate);
    formData.set("profileImage", formValues.profileImage);

    startTransition(async () => {
      try {
        const result = await updateProfileAction(formData);

        if (result.success) {
          setSavedValues({ ...formValues });
          setIsEditing(false);
          toast.success(result.message);
        } else {
          toast.error(result.message);
        }
      } catch {
        toast.error("Terjadi kesalahan saat menyimpan profil.");
      }
    });
  }

  const inputClassName =
    "h-11 rounded-xl bg-background shadow-none";

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Foto Profil</h3>
            <p className="text-xs text-muted-foreground">
              Gunakan foto untuk mengenali akunmu.
            </p>
          </div>

          {isEditing && (
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              Mode Edit
            </span>
          )}
        </div>

        <div className="rounded-2xl border border-border/70 bg-muted/20 p-4 sm:p-5">
          <ProfileImageUploader
            value={formValues.profileImage}
            fallback={formValues.name.trim().charAt(0).toUpperCase()}
            disabled={!isEditing || isPending}
            onChange={(imageUrl) =>
              handleChange("profileImage", imageUrl)
            }
          />
        </div>
      </section>

      <div className="border-t border-border/70" />

      <section className="space-y-5">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Detail Informasi</h3>
          <p className="text-xs text-muted-foreground">
            Pastikan informasi akunmu sudah benar dan terbaru.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name" className="flex items-center gap-2">
              <UserRound className="size-3.5 text-muted-foreground" />
              Nama Lengkap
            </Label>

            <Input
              id="name"
              name="name"
              value={formValues.name}
              onChange={(event) =>
                handleChange("name", event.target.value)
              }
              placeholder="Masukkan nama lengkap"
              minLength={2}
              maxLength={100}
              required
              disabled={!isEditing || isPending}
              className={inputClassName}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="flex items-center gap-2">
              <Mail className="size-3.5 text-muted-foreground" />
              Alamat Email
            </Label>

            <Input
              id="email"
              type="email"
              value={initialData.email}
              disabled
              readOnly
              className={`${inputClassName} bg-muted/50`}
            />

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              <ShieldCheck className="mr-1 inline size-3" />
              Email utama akun dan tidak dapat diubah di sini.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone" className="flex items-center gap-2">
              <Phone className="size-3.5 text-muted-foreground" />
              Nomor Telepon
            </Label>

            <Input
              id="phone"
              name="phone"
              type="tel"
              value={formValues.phone}
              onChange={(event) =>
                handleChange("phone", event.target.value)
              }
              placeholder="Contoh: 081234567890"
              maxLength={20}
              disabled={!isEditing || isPending}
              className={inputClassName}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="gender" className="flex items-center gap-2">
              <VenusAndMars className="size-3.5 text-muted-foreground" />
              Jenis Kelamin
            </Label>

            <select
              id="gender"
              name="gender"
              value={formValues.gender}
              onChange={(event) =>
                handleChange("gender", event.target.value)
              }
              disabled={!isEditing || isPending}
              className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm shadow-none outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Pilih jenis kelamin</option>
              <option value="MALE">Laki-laki</option>
              <option value="FEMALE">Perempuan</option>
              <option value="OTHER">Lainnya</option>
            </select>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="birthDate" className="flex items-center gap-2">
              <CalendarDays className="size-3.5 text-muted-foreground" />
              Tanggal Lahir
            </Label>

            <Input
              id="birthDate"
              name="birthDate"
              type="date"
              value={formValues.birthDate}
              onChange={(event) =>
                handleChange("birthDate", event.target.value)
              }
              max={new Date().toISOString().slice(0, 10)}
              disabled={!isEditing || isPending}
              className={`${inputClassName} sm:max-w-[calc(50%-0.625rem)]`}
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {isEditing
            ? "Pastikan perubahan sudah benar sebelum disimpan."
            : "Informasi akun hanya dapat diubah melalui mode edit."}
        </p>

        <div className="flex justify-end gap-2">
          {isEditing ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={isPending}
                className="rounded-xl"
              >
                <X className="size-4" />
                Batal
              </Button>

              <Button
                type="submit"
                disabled={isPending}
                className="rounded-xl"
              >
                {isPending ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                {isPending ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              onClick={() => setIsEditing(true)}
              className="rounded-xl"
            >
              <Pencil className="size-4" />
              Edit Profil
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
