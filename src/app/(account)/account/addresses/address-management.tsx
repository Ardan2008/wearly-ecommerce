"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Star,
  LoaderCircle,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  createAddressAction,
  updateAddressAction,
  setDefaultAddressAction,
  deleteAddressAction,
} from "./actions";

import { RegionSelects } from "./region-selects";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Address = {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  village: string;
  postalCode: string;
  addressDetail: string;
  isDefault: boolean;
};

type AddressFormData = Omit<Address, "id">;

type AddressManagementProps = {
  addresses: Address[];
};

const emptyForm: AddressFormData = {
  recipientName: "",
  phone: "",
  province: "",
  city: "",
  district: "",
  village: "",
  postalCode: "",
  addressDetail: "",
  isDefault: false,
};

export function AddressManagement({
  addresses,
}: AddressManagementProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(
    null
  );
  const [formData, setFormData] = useState<AddressFormData>(emptyForm);

  const isEditingDefaultAddress = addresses.some(
    (address) => address.id === editingAddressId && address.isDefault
  );

  function updateField(
    field: keyof AddressFormData,
    value: string | boolean
  ) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function openCreateForm() {
    setEditingAddressId(null);
    setFormData({
      ...emptyForm,
      isDefault: addresses.length === 0,
    });
    setIsFormOpen(true);
  }

  function openEditForm(address: Address) {
    setEditingAddressId(address.id);
    setFormData({
      recipientName: address.recipientName,
      phone: address.phone,
      province: address.province,
      city: address.city,
      district: address.district,
      village: address.village,
      postalCode: address.postalCode,
      addressDetail: address.addressDetail,
      isDefault: address.isDefault,
    });
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingAddressId(null);
    setFormData(emptyForm);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const data = new FormData();

    Object.entries(formData).forEach(([key, value]) => {
      data.set(key, String(value));
    });

    startTransition(async () => {
      const result = editingAddressId
        ? await updateAddressAction(editingAddressId, data)
        : await createAddressAction(data);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      closeForm();
      router.refresh();
    });
  }

  function handleSetDefault(addressId: string) {
    startTransition(async () => {
      const result = await setDefaultAddressAction(addressId);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      router.refresh();
    });
  }

  function handleDelete(addressId: string) {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin menghapus alamat ini?"
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteAddressAction(addressId);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold">Daftar Alamat</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola alamat pengiriman untuk pesanan WEARLY.
          </p>
        </div>

        {!isFormOpen && (
          <Button onClick={openCreateForm}>
            <Plus className="size-4" />
            Tambah Alamat
          </Button>
        )}
      </div>

      {isFormOpen && (
        <Card>
          <CardContent className="space-y-6 pt-6">
            <div>
              <h3 className="font-semibold">
                {editingAddressId ? "Edit Alamat" : "Tambah Alamat Baru"}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Lengkapi informasi alamat pengiriman di bawah ini.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="recipientName">Nama Penerima</Label>
                  <Input
                    id="recipientName"
                    value={formData.recipientName}
                    onChange={(event) =>
                      updateField("recipientName", event.target.value)
                    }
                    placeholder="Nama lengkap penerima"
                    maxLength={100}
                    required
                    disabled={isPending}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Nomor Telepon</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    placeholder="Contoh: 081234567890"
                    maxLength={20}
                    required
                    disabled={isPending}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Wilayah Pengiriman</Label>
                <RegionSelects
                  initialProvince={formData.province}
                  initialCity={formData.city}
                  initialDistrict={formData.district}
                  initialVillage={formData.village}
                  disabled={isPending}
                  onChange={(values) => {
                    setFormData((current) => ({
                      ...current,
                      ...values,
                    }));
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  Pilih wilayah secara berurutan mulai dari provinsi hingga
                  desa atau kelurahan.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="postalCode">Kode Pos</Label>
                <Input
                  id="postalCode"
                  inputMode="numeric"
                  value={formData.postalCode}
                  onChange={(event) =>
                    updateField("postalCode", event.target.value)
                  }
                  placeholder="Kode pos terisi otomatis jika tersedia"
                  maxLength={10}
                  required
                  disabled={isPending}
                />
                <p className="text-xs text-muted-foreground">
                  Kode pos akan diisi otomatis jika tersedia dari data
                  wilayah. Kamu tetap bisa memperbaikinya secara manual.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="addressDetail">Detail Alamat</Label>
                <textarea
                  id="addressDetail"
                  value={formData.addressDetail}
                  onChange={(event) =>
                    updateField("addressDetail", event.target.value)
                  }
                  placeholder="Nama jalan, nomor rumah, RT/RW, patokan, dan detail lainnya."
                  maxLength={5000}
                  required
                  disabled={isPending}
                  rows={4}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={formData.isDefault}
                  onChange={(event) =>
                    updateField("isDefault", event.target.checked)
                  }
                  disabled={isPending || isEditingDefaultAddress}
                  className="size-4 rounded border-input accent-foreground"
                />
                {isEditingDefaultAddress
                  ? "Alamat ini sudah menjadi alamat utama"
                  : "Jadikan sebagai alamat utama"}
              </label>

              <Separator />

              <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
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
                  {isPending
                    ? "Menyimpan..."
                    : editingAddressId
                      ? "Simpan Perubahan"
                      : "Simpan Alamat"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {addresses.length === 0 && !isFormOpen ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted">
              <MapPin className="size-6 text-muted-foreground" />
            </div>

            <h3 className="font-semibold">Belum Ada Alamat</h3>

            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Tambahkan alamat pengiriman agar pesananmu dapat dikirim ke
              tempat yang tepat.
            </p>

            <Button className="mt-5" onClick={openCreateForm}>
              <Plus className="size-4" />
              Tambah Alamat
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {addresses.map((address) => (
            <Card key={address.id}>
              <CardContent className="space-y-4 pt-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <MapPin className="size-5 text-muted-foreground" />
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">
                          {address.recipientName}
                        </h3>

                        {address.isDefault && (
                          <Badge variant="secondary">
                            <Star className="mr-1 size-3" />
                            Alamat Utama
                          </Badge>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {address.phone}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEditForm(address)}
                      disabled={isPending || isFormOpen}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>

                    {!address.isDefault && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleSetDefault(address.id)}
                        disabled={isPending || isFormOpen}
                      >
                        <Star className="size-3.5" />
                        Jadikan Utama
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(address.id)}
                      disabled={isPending || isFormOpen}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                      Hapus
                    </Button>
                  </div>
                </div>

                <Separator />

                <div className="space-y-1 text-sm leading-relaxed text-muted-foreground">
                  <p>{address.addressDetail}</p>
                  <p>
                    {address.village}, {address.district}, {address.city},{" "}
                    {address.province} {address.postalCode}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
