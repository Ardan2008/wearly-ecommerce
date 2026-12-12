"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";

import { updateProductAction } from "./product-actions";
import {
  ProductImageUploader,
  type ProductImageValue,
} from "./product-image-uploader";

type SelectOption = {
  id: string;
  name: string;
};

type ColorOption = SelectOption & {
  hexCode: string | null;
};

type ProductEditFormProps = {
  basePath: string;
  product: {
    id: string;
    name: string;
    categoryId: string;
    description: string;
    audiences: string[];
    images: ProductImageValue[];
    variants: {
      id: string;
      sizeId: string;
      colorId: string;
      sku: string;
      price: string;
      stockQuantity: string;
    }[];
    status: "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
  };
  categories: SelectOption[];
  audiences: SelectOption[];
  sizes: SelectOption[];
  colors: ColorOption[];
};

const productEditSchema = z.object({
  name: z.string().trim().min(1, "Nama produk wajib diisi.").max(150),
  categoryId: z.string().min(1, "Kategori wajib dipilih."),
  description: z.string().trim(),
  audiences: z.array(z.string()).min(1, "Pilih minimal satu audiens."),
  images: z
    .array(
      z.object({
        imageUrl: z.string().url(),
        isPrimary: z.boolean(),
      })
    )
    .min(1, "Tambahkan minimal satu gambar produk.")
    .max(5, "Maksimal 5 gambar produk.")
    .refine(
      (images) => images.filter((image) => image.isPrimary).length === 1,
      "Tentukan tepat satu gambar utama."
    ),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        sizeId: z.string().min(1, "Ukuran wajib dipilih."),
        colorId: z.string().min(1, "Warna wajib dipilih."),
        sku: z.string().trim().min(1, "SKU wajib diisi.").max(100),
        price: z
          .string()
          .regex(/^\d+$/, "Masukkan harga yang valid.")
          .refine((value) => Number(value) > 0, "Harga harus lebih dari 0."),
        stockQuantity: z
          .string()
          .regex(/^\d+$/, "Stok harus berupa bilangan bulat.")
          .refine(
            (value) => Number(value) <= 2147483647,
            "Stok melebihi batas maksimum."
          ),
      })
    )
    .min(1, "Produk harus memiliki minimal satu varian."),
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"]),
});

type ProductEditValues = z.infer<typeof productEditSchema>;

function formatRupiah(value: string | number) {
  const numericValue = String(value).replace(/\D/g, "");

  if (!numericValue) return "";

  return new Intl.NumberFormat("id-ID").format(Number(numericValue));
}

function normalizePrice(value: string) {
  return value.replace(/\D/g, "");
}

export function ProductEditForm({
  basePath,
  product,
  categories: initialCategories,
  audiences,
  sizes,
  colors,
}: ProductEditFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProductEditValues>({
    resolver: zodResolver(productEditSchema),
    defaultValues: {
      name: product.name,
      categoryId: product.categoryId,
      description: product.description,
      audiences: product.audiences,
      images: product.images,
      variants: product.variants.map((variant) => ({
        ...variant,
        price: normalizePrice(variant.price),
      })),
      status: product.status,
    },
  });

  const {
    fields: variantFields,
    append,
    remove,
  } = useFieldArray({
    control,
    name: "variants",
  });

  const selectedAudiences =
    useWatch({
      control,
      name: "audiences",
    }) ?? [];

  const images =
    useWatch({
      control,
      name: "images",
    }) ?? [];

  const variants =
    useWatch({
      control,
      name: "variants",
    }) ?? [];

  function toggleAudience(audienceId: string) {
    const updated = selectedAudiences.includes(audienceId)
      ? selectedAudiences.filter((id) => id !== audienceId)
      : [...selectedAudiences, audienceId];

    setValue("audiences", updated, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  function handleImagesChange(nextImages: ProductImageValue[]) {
    setValue("images", nextImages, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  function onSubmit(values: ProductEditValues) {
    setSubmitMessage("");
    setSubmitError(false);

    startTransition(async () => {
      try {
        const result = await updateProductAction({
          productId: product.id,
          ...values,
        });

        if (!result.success) {
          setSubmitError(true);
          setSubmitMessage(result.message);
          return;
        }

        router.push(`${basePath}/${product.id}`);
        router.refresh();
      } catch {
        setSubmitError(true);
        setSubmitMessage(
          "Terjadi kesalahan saat memperbarui produk. Silakan coba kembali."
        );
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Informasi Produk */}

      <section className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
        <div>
          <h2 className="font-semibold text-neutral-900">
            Informasi Produk
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Perbarui informasi dasar produk.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-neutral-700">
            Nama Produk <span className="text-red-500">*</span>
          </label>

          <input
            {...register("name")}
            maxLength={150}
            placeholder="Contoh: Oversized T-Shirt"
            className="w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
          />

          {errors.name && (
            <p className="text-xs text-red-600">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-neutral-700">
            Kategori <span className="text-red-500">*</span>
          </label>

          <select
            {...register("categoryId")}
            className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
          >
            <option value="">Pilih kategori</option>
            {initialCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          {errors.categoryId && (
            <p className="text-xs text-red-600">
              {errors.categoryId.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-neutral-700">
            Deskripsi
          </label>

          <textarea
            {...register("description")}
            rows={4}
            placeholder="Jelaskan detail produk..."
            className="w-full resize-y rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
          />
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium text-neutral-700">
            Target Audiens <span className="text-red-500">*</span>
          </label>

          <div className="flex flex-wrap gap-3">
            {audiences.map((audience) => (
              <label
                key={audience.id}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm hover:bg-neutral-50"
              >
                <input
                  type="checkbox"
                  checked={selectedAudiences.includes(audience.id)}
                  onChange={() => toggleAudience(audience.id)}
                  className="accent-black"
                />
                {audience.name}
              </label>
            ))}
          </div>

          {errors.audiences && (
            <p className="text-xs text-red-600">
              {errors.audiences.message}
            </p>
          )}
        </div>
      </section>

      {/* Gambar Produk */}

      <section className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
        <ProductImageUploader
          value={images}
          onChange={handleImagesChange}
          maxImages={5}
        />

        {errors.images && (
          <p className="mt-3 text-xs text-red-600">
            {errors.images.message}
          </p>
        )}
      </section>

      {/* Varian Produk */}

      <section className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-neutral-900">
              Varian Produk
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Perbarui ukuran, warna, SKU, harga, dan stok.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              append({
                sizeId: "",
                colorId: "",
                sku: "",
                price: "",
                stockQuantity: "0",
              })
            }
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm font-medium hover:bg-neutral-50"
          >
            <Plus className="size-4" />
            Tambah Varian
          </button>
        </div>

        <div className="space-y-4">
          {variantFields.map((field, index) => {
            const isExistingVariant = Boolean(variants[index]?.id);

            return (
              <div
                key={field.id}
                className="space-y-4 rounded-lg border border-neutral-200 p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-neutral-800">
                      Varian {index + 1}
                    </h3>
                    {isExistingVariant && (
                      <p className="mt-1 text-xs text-neutral-400">
                        Varian tersimpan
                      </p>
                    )}
                  </div>

                  {variantFields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      title="Hapus varian dari formulir"
                      aria-label={`Hapus varian ${index + 1}`}
                      className="rounded-md p-2 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm text-neutral-600">
                      Ukuran *
                    </label>

                    <select
                      {...register(`variants.${index}.sizeId`)}
                      className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="">Pilih ukuran</option>
                      {sizes.map((size) => (
                        <option key={size.id} value={size.id}>
                          {size.name}
                        </option>
                      ))}
                    </select>

                    {errors.variants?.[index]?.sizeId && (
                      <p className="text-xs text-red-600">
                        {errors.variants[index].sizeId.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm text-neutral-600">
                      Warna *
                    </label>

                    <select
                      {...register(`variants.${index}.colorId`)}
                      className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-sm"
                    >
                      <option value="">Pilih warna</option>
                      {colors.map((color) => (
                        <option key={color.id} value={color.id}>
                          {color.name}
                        </option>
                      ))}
                    </select>

                    {errors.variants?.[index]?.colorId && (
                      <p className="text-xs text-red-600">
                        {errors.variants[index].colorId.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm text-neutral-600">SKU *</label>

                    <input
                      {...register(`variants.${index}.sku`)}
                      maxLength={100}
                      placeholder="Contoh: WRY-TSH-BLK-M"
                      className="w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                    />

                    {errors.variants?.[index]?.sku && (
                      <p className="text-xs text-red-600">
                        {errors.variants[index].sku.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm text-neutral-600">
                      Harga (Rp) *
                    </label>

                    <input
                      value={formatRupiah(variants[index]?.price ?? "")}
                      onChange={(event) => {
                        setValue(
                          `variants.${index}.price`,
                          normalizePrice(event.target.value),
                          {
                            shouldValidate: true,
                            shouldDirty: true,
                          }
                        );
                      }}
                      inputMode="numeric"
                      placeholder="Contoh: 150.000"
                      className="w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                    />

                    {errors.variants?.[index]?.price && (
                      <p className="text-xs text-red-600">
                        {errors.variants[index].price.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm text-neutral-600">
                      Jumlah Stok *
                    </label>

                    <input
                      {...register(`variants.${index}.stockQuantity`)}
                      type="number"
                      min="0"
                      max="2147483647"
                      inputMode="numeric"
                      className="w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm outline-none focus:border-neutral-500"
                    />

                    {errors.variants?.[index]?.stockQuantity && (
                      <p className="text-xs text-red-600">
                        {errors.variants[index].stockQuantity.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {errors.variants?.root && (
          <p className="text-xs text-red-600">
            {errors.variants.root.message}
          </p>
        )}
      </section>

      {/* Status Produk */}

      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
        <div>
          <h2 className="font-semibold text-neutral-900">Status Produk</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Tentukan status produk.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["DRAFT", "Draft", "Produk belum ditampilkan kepada pelanggan."],
              ["ACTIVE", "Active", "Produk siap ditampilkan di katalog."],
              ["INACTIVE", "Inactive", "Produk tidak ditampilkan sementara."],
              ["ARCHIVED", "Archived", "Produk diarsipkan."],
            ] as const
          ).map(([value, label, description]) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-neutral-200 p-4"
            >
              <input
                {...register("status")}
                type="radio"
                value={value}
                className="mt-1 accent-black"
              />

              <div>
                <p className="text-sm font-medium">{label}</p>
                <p className="mt-1 text-xs text-neutral-500">
                  {description}
                </p>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Tombol Form */}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push(`${basePath}/${product.id}`)}
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 px-5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
        >
          <ArrowLeft className="size-4" />
          Batal
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save className="size-4" />
          {isPending ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </div>

      {submitMessage && (
        <p
          role="alert"
          className={`rounded-lg border p-3 text-sm ${
            submitError
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-green-200 bg-green-50 text-green-800"
          }`}
        >
          {submitMessage}
        </p>
      )}
    </form>
  );
}