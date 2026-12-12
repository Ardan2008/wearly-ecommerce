"use client";

import { useState, useTransition, type FormEvent } from "react";
import { LoaderCircle, Pencil, Save, X } from "lucide-react";
import { toast } from "sonner";

import { updateProfileAction } from "./actions";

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
  };
};

type ProfileValues = {
  name: string;
  phone: string;
  gender: string;
  birthDate: string;
};

export function ProfileForm({ initialData }: ProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const [isEditing, setIsEditing] = useState(false);

  const [savedValues, setSavedValues] = useState<ProfileValues>({
    name: initialData.name,
    phone: initialData.phone,
    gender: initialData.gender,
    birthDate: initialData.birthDate,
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Nama Lengkap</Label>
        <Input
          id="name"
          name="name"
          value={formValues.name}
          onChange={(event) => handleChange("name", event.target.value)}
          placeholder="Masukkan nama lengkap"
          minLength={2}
          maxLength={100}
          required
          disabled={!isEditing || isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Alamat Email</Label>
        <Input
          id="email"
          type="email"
          value={initialData.email}
          disabled
          readOnly
        />
        <p className="text-xs text-muted-foreground">
          Email digunakan untuk login dan tidak dapat diubah di halaman ini.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Nomor Telepon</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          value={formValues.phone}
          onChange={(event) => handleChange("phone", event.target.value)}
          placeholder="Contoh: 081234567890"
          maxLength={20}
          disabled={!isEditing || isPending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="gender">Jenis Kelamin</Label>
        <select
          id="gender"
          name="gender"
          value={formValues.gender}
          onChange={(event) => handleChange("gender", event.target.value)}
          disabled={!isEditing || isPending}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="">Pilih jenis kelamin</option>
          <option value="MALE">Laki-laki</option>
          <option value="FEMALE">Perempuan</option>
          <option value="OTHER">Lainnya</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="birthDate">Tanggal Lahir</Label>
        <Input
          id="birthDate"
          name="birthDate"
          type="date"
          value={formValues.birthDate}
          onChange={(event) => handleChange("birthDate", event.target.value)}
          max={new Date().toISOString().slice(0, 10)}
          disabled={!isEditing || isPending}
        />
      </div>

      <div className="flex justify-end gap-2 border-t pt-5">
        {isEditing ? (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isPending}
            >
              <X className="size-4" />
              Batal
            </Button>

            <Button type="submit" disabled={isPending}>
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
          >
            <Pencil className="size-4" />
            Edit Profil
          </Button>
        )}
      </div>
    </form>
  );
}
