"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  role: "OWNER" | "ADMIN";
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
      }),
    )
    .min(1, "Tambahkan minimal satu gambar produk.")
    .max(5, "Maksimal 5 gambar produk.")
    .refine(
      (images) => images.filter((image) => image.isPrimary).length === 1,
      "Tentukan tepat satu gambar utama.",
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
            "Stok melebihi batas maksimum.",
          ),
      }),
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
  role,
  basePath,
  product,
  categories,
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

  const selectedCategoryId =
    useWatch({
      control,
      name: "categoryId",
    }) ?? "";

  const selectedStatus =
    useWatch({
      control,
      name: "status",
    }) ?? "DRAFT";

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
          "Terjadi kesalahan saat memperbarui produk. Silakan coba kembali.",
        );
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Informasi Produk */}

      <Card>
        <CardHeader>
          <CardTitle>Informasi Produk</CardTitle>
          <CardDescription>
            Perbarui informasi dasar produk.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="product-name">
              Nama Produk <span className="text-destructive">*</span>
            </Label>

            <Input
              id="product-name"
              {...register("name")}
              maxLength={150}
              placeholder="Contoh: Oversized T-Shirt"
              aria-invalid={Boolean(errors.name)}
            />

            {errors.name && (
              <p className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-category">
              Kategori <span className="text-destructive">*</span>
            </Label>

            <Select
              value={selectedCategoryId || null}
              onValueChange={(value) =>
                setValue("categoryId", value ?? "", {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
            >
              <SelectTrigger
                id="product-category"
                className="w-full"
                aria-invalid={Boolean(errors.categoryId)}
              >
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>

              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {errors.categoryId && (
              <p className="text-xs text-destructive">
                {errors.categoryId.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-description">Deskripsi</Label>

            <textarea
              id="product-description"
              {...register("description")}
              rows={4}
              placeholder="Jelaskan detail produk..."
              className="flex min-h-24 w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          <div className="space-y-3">
            <Label>
              Target Audiens <span className="text-destructive">*</span>
            </Label>

            <div className="flex flex-wrap gap-3">
              {audiences.map((audience) => (
                <label
                  key={audience.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-muted/50"
                >
                  <Checkbox
                    checked={selectedAudiences.includes(audience.id)}
                    onCheckedChange={() => toggleAudience(audience.id)}
                  />
                  <span>{audience.name}</span>
                </label>
              ))}
            </div>

            {errors.audiences && (
              <p className="text-xs text-destructive">
                {errors.audiences.message}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Gambar Produk */}

      <Card>
        <CardContent className="pt-6">
          <ProductImageUploader
            value={images}
            onChange={handleImagesChange}
            maxImages={5}
          />

          {errors.images && (
            <p className="mt-3 text-xs text-destructive">
              {errors.images.message}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Varian Produk */}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>Varian Produk</CardTitle>
              <CardDescription>
                Perbarui ukuran, warna, SKU, harga, dan stok.
              </CardDescription>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                append({
                  sizeId: "",
                  colorId: "",
                  sku: "",
                  price: "",
                  stockQuantity: "0",
                })
              }
            >
              <Plus className="size-4" />
              Tambah Varian
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {variantFields.map((field, index) => {
            const isExistingVariant = Boolean(variants[index]?.id);

            return (
              <div
                key={field.id}
                className="space-y-4 rounded-lg border p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium">
                      Varian {index + 1}
                    </h3>

                    {isExistingVariant && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Varian tersimpan
                      </p>
                    )}
                  </div>

                  {variantFields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => remove(index)}
                      title="Hapus varian dari formulir"
                      aria-label={`Hapus varian ${index + 1}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Ukuran */}

                  <div className="space-y-2">
                    <Label>
                      Ukuran <span className="text-destructive">*</span>
                    </Label>

                    <Select
                      value={variants[index]?.sizeId || null}
                      onValueChange={(value) =>
                        setValue(
                          `variants.${index}.sizeId`,
                          value ?? "",
                          {
                            shouldValidate: true,
                            shouldDirty: true,
                          },
                        )
                      }
                    >
                      <SelectTrigger
                        className="w-full"
                        aria-invalid={Boolean(
                          errors.variants?.[index]?.sizeId,
                        )}
                      >
                        <SelectValue placeholder="Pilih ukuran" />
                      </SelectTrigger>

                      <SelectContent>
                        {sizes.map((size) => (
                          <SelectItem key={size.id} value={size.id}>
                            {size.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {errors.variants?.[index]?.sizeId && (
                      <p className="text-xs text-destructive">
                        {errors.variants[index]?.sizeId?.message}
                      </p>
                    )}
                  </div>

                  {/* Warna */}

                  <div className="space-y-2">
                    <Label>
                      Warna <span className="text-destructive">*</span>
                    </Label>

                    <Select
                      value={variants[index]?.colorId || null}
                      onValueChange={(value) =>
                        setValue(
                          `variants.${index}.colorId`,
                          value ?? "",
                          {
                            shouldValidate: true,
                            shouldDirty: true,
                          },
                        )
                      }
                    >
                      <SelectTrigger
                        className="w-full"
                        aria-invalid={Boolean(
                          errors.variants?.[index]?.colorId,
                        )}
                      >
                        <SelectValue placeholder="Pilih warna" />
                      </SelectTrigger>

                      <SelectContent>
                        {colors.map((color) => (
                          <SelectItem key={color.id} value={color.id}>
                            <span className="flex items-center gap-2">
                              {color.hexCode && (
                                <span
                                  className="size-3.5 rounded-full border"
                                  style={{
                                    backgroundColor: color.hexCode,
                                  }}
                                />
                              )}
                              {color.name}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {errors.variants?.[index]?.colorId && (
                      <p className="text-xs text-destructive">
                        {errors.variants[index]?.colorId?.message}
                      </p>
                    )}
                  </div>

                  {/* SKU */}

                  <div className="space-y-2">
                    <Label htmlFor={`variant-sku-${index}`}>
                      SKU <span className="text-destructive">*</span>
                    </Label>

                    <Input
                      id={`variant-sku-${index}`}
                      {...register(`variants.${index}.sku`)}
                      maxLength={100}
                      placeholder="Contoh: WRY-TSH-BLK-M"
                      aria-invalid={Boolean(
                        errors.variants?.[index]?.sku,
                      )}
                    />

                    {errors.variants?.[index]?.sku && (
                      <p className="text-xs text-destructive">
                        {errors.variants[index]?.sku?.message}
                      </p>
                    )}
                  </div>

                  {/* Harga */}

                  <div className="space-y-2">
                    <Label htmlFor={`variant-price-${index}`}>
                      Harga (Rp) <span className="text-destructive">*</span>
                    </Label>

                    <Input
                      id={`variant-price-${index}`}
                      value={formatRupiah(variants[index]?.price ?? "")}
                      onChange={(event) => {
                        setValue(
                          `variants.${index}.price`,
                          normalizePrice(event.target.value),
                          {
                            shouldValidate: true,
                            shouldDirty: true,
                          },
                        );
                      }}
                      inputMode="numeric"
                      placeholder="Contoh: 150.000"
                      aria-invalid={Boolean(
                        errors.variants?.[index]?.price,
                      )}
                    />

                    {errors.variants?.[index]?.price && (
                      <p className="text-xs text-destructive">
                        {errors.variants[index]?.price?.message}
                      </p>
                    )}
                  </div>

                  {/* Stok */}

                  <div className="space-y-2">
                    <Label htmlFor={`variant-stock-${index}`}>
                      Jumlah Stok <span className="text-destructive">*</span>
                    </Label>

                    <Input
                      id={`variant-stock-${index}`}
                      {...register(`variants.${index}.stockQuantity`)}
                      type="number"
                      min="0"
                      max="2147483647"
                      inputMode="numeric"
                      aria-invalid={Boolean(
                        errors.variants?.[index]?.stockQuantity,
                      )}
                    />

                    {errors.variants?.[index]?.stockQuantity && (
                      <p className="text-xs text-destructive">
                        {errors.variants[index]?.stockQuantity?.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {errors.variants?.root && (
            <p className="text-xs text-destructive">
              {errors.variants.root.message}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Status Produk */}

      <Card>
        <CardHeader>
          <CardTitle>Status Produk</CardTitle>
          <CardDescription>
            Tentukan status produk di katalog WEARLY.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {role === "ADMIN" && product.status === "ARCHIVED" ? (
            <div className="rounded-lg border bg-muted/40 p-4">
              <p className="text-sm font-medium">Archived</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Produk ini sudah diarsipkan. Hanya OWNER yang dapat mengubah
                status arsip.
              </p>
            </div>
          ) : (
            <RadioGroup
              value={selectedStatus}
              onValueChange={(value) =>
                setValue("status", value as ProductEditValues["status"], {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              className="grid gap-3 sm:grid-cols-2"
            >
              {(
                [
                  [
                    "DRAFT",
                    "Draft",
                    "Produk belum ditampilkan kepada pelanggan.",
                  ],
                  [
                    "ACTIVE",
                    "Active",
                    "Produk siap ditampilkan di katalog.",
                  ],
                  [
                    "INACTIVE",
                    "Inactive",
                    "Produk tidak ditampilkan sementara.",
                  ],
                  ["ARCHIVED", "Archived", "Produk diarsipkan."],
                ] as const
              )
                .filter(([value]) => role === "OWNER" || value !== "ARCHIVED")
                .map(([value, label, description]) => (
                  <Label
                    key={value}
                    htmlFor={`product-status-${value}`}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 font-normal transition-colors hover:bg-muted/50"
                  >
                    <RadioGroupItem
                      id={`product-status-${value}`}
                      value={value}
                      className="mt-0.5"
                    />

                    <span className="space-y-1">
                      <span className="block text-sm font-medium">
                        {label}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {description}
                      </span>
                    </span>
                  </Label>
                ))}
            </RadioGroup>
          )}
        </CardContent>
      </Card>

      {/* Tombol Form */}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(`${basePath}/${product.id}`)}
        >
          <ArrowLeft className="size-4" />
          Batal
        </Button>

        <Button type="submit" disabled={isPending}>
          <Save className="size-4" />
          {isPending ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
      </div>

      {submitMessage && (
        <div
          role="alert"
          className={`rounded-lg border p-3 text-sm ${
            submitError
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "border-green-200 bg-green-50 text-green-800"
          }`}
        >
          {submitMessage}
        </div>
      )}
    </form>
  );
}
