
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
import {
  Plus,
  Trash2,
  Save,
  ArrowLeft,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  createProductAction,
  createProductReferenceAction,
} from "./product-actions";

import {
  ProductImageUploader,
  type ProductImageValue,
} from "./product-image-uploader";

/* Types */

type SelectOption = {
  id: string;
  name: string;
};

type ColorOption = SelectOption & {
  hexCode: string | null;
};

type ProductCreateFormProps = {
  basePath: string;
  categories: SelectOption[];
  audiences: SelectOption[];
  sizes: SelectOption[];
  colors: ColorOption[];
};

type ReferenceType = "category" | "audience" | "size" | "color";

/* Validation Schema */

function formatRupiah(value: string | number) {
  const numericValue = String(value).replace(/\D/g, "");

  if (!numericValue) return "";

  return new Intl.NumberFormat("id-ID").format(
    Number(numericValue)
  );
}

const productSchema = z.object({
  name: z.string().trim().min(1, "Nama produk wajib diisi.").max(150),
  categoryId: z.string().min(1, "Kategori wajib dipilih."),
  brand: z.string().trim().max(100, "Maksimal 100 karakter."),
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
    .refine(
      (images) => images.filter((image) => image.isPrimary).length === 1,
      "Tentukan tepat satu gambar utama."
    ),
  variants: z
    .array(
      z.object({
        sizeId: z.string().min(1, "Ukuran wajib dipilih."),
        colorId: z.string().min(1, "Warna wajib dipilih."),
        sku: z.string().trim().min(1, "SKU wajib diisi.").max(100),
        price: z
          .string()
          .regex(/^\d+$/, "Masukkan harga yang valid.")
          .refine(
            (value) => Number(value) > 0,
            "Harga harus lebih dari 0."
          )
          .refine(
            (value) => Number(value) <= 9999999999,
            "Harga melebihi batas maksimum."
          ),
        stockQuantity: z
          .string()
          .regex(/^\d+$/, "Stok harus berupa bilangan bulat.")
          .refine(
            (value) => Number(value) <= 4294967295,
            "Stok melebihi batas maksimum."
          ),
      })
    )
    .min(1, "Tambahkan minimal satu varian."),
  status: z.enum(["DRAFT", "ACTIVE"]),
});

type ProductFormValues = z.infer<typeof productSchema>;

/* Main Component */

export function ProductCreateForm(props: ProductCreateFormProps) {
  const { basePath } = props;

  /* Master Data */

  const [categories, setCategories] = useState(props.categories);
  const [audiences, setAudiences] = useState(props.audiences);
  const [sizes, setSizes] = useState(props.sizes);
  const [colors, setColors] = useState(props.colors);

  /* Router and Submit State */

  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState(false);

  /* Reference Dialog State */

  const [referenceType, setReferenceType] =
    useState<ReferenceType | null>(null);

  const [referenceName, setReferenceName] = useState("");
  const [referenceHexCode, setReferenceHexCode] = useState("#000000");
  const [referenceError, setReferenceError] = useState("");
  const [isCreatingReference, setIsCreatingReference] = useState(false);

  /* React Hook Form */

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      categoryId: "",
      brand: "",
      description: "",
      audiences: [],
      images: [],
      variants: [
        {
          sizeId: "",
          colorId: "",
          sku: "",
          price: "",
          stockQuantity: "0",
        },
      ],
      status: "DRAFT",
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

  /* Watch Form Values */

  const selectedCategoryId =
    useWatch({ control, name: "categoryId" }) ?? "";

  const selectedAudiences =
    useWatch({ control, name: "audiences" }) ?? [];

  const selectedStatus =
    useWatch({ control, name: "status" }) ?? "DRAFT";

  const images =
    useWatch({ control, name: "images" }) ?? [];

  const variants =
    useWatch({ control, name: "variants" }) ?? [];

  /* Open Reference Dialog */

  function openReferenceDialog(type: ReferenceType) {
    setReferenceType(type);
    setReferenceName("");
    setReferenceHexCode("#000000");
    setReferenceError("");
  }

  /* Create Reference Data */

  async function handleCreateReference() {
    if (!referenceType) return;

    if (!referenceName.trim()) {
      setReferenceError("Nama wajib diisi.");
      return;
    }

    if (
      referenceType === "color" &&
      !/^#[0-9A-Fa-f]{6}$/.test(referenceHexCode)
    ) {
      setReferenceError("Format HEX harus seperti #000000.");
      return;
    }

    setReferenceError("");
    setIsCreatingReference(true);

    try {
      const result = await createProductReferenceAction({
        type: referenceType,
        name: referenceName.trim(),
        ...(referenceType === "color"
          ? { hexCode: referenceHexCode }
          : {}),
      });

      if (!result.success || !result.item) {
        setReferenceError(result.message);
        return;
      }

      const item = result.item;

      switch (referenceType) {
        case "category": {
          setCategories((current) => [
            ...current,
            { id: item.id, name: item.name },
          ]);

          setValue("categoryId", item.id, {
            shouldValidate: true,
            shouldDirty: true,
          });

          break;
        }

        case "audience": {
          setAudiences((current) => [
            ...current,
            { id: item.id, name: item.name },
          ]);

          setValue(
            "audiences",
            [...selectedAudiences, item.id],
            {
              shouldValidate: true,
              shouldDirty: true,
            }
          );

          break;
        }

        case "size": {
          setSizes((current) => [
            ...current,
            { id: item.id, name: item.name },
          ]);

          if (!getValues("variants.0.sizeId")) {
            setValue("variants.0.sizeId", item.id, {
              shouldValidate: true,
              shouldDirty: true,
            });
          }

          break;
        }

        case "color": {
          setColors((current) => [
            ...current,
            {
              id: item.id,
              name: item.name,
              hexCode: item.hexCode ?? null,
            },
          ]);

          if (!getValues("variants.0.colorId")) {
            setValue("variants.0.colorId", item.id, {
              shouldValidate: true,
              shouldDirty: true,
            });
          }

          break;
        }
      }

      setReferenceType(null);
    } catch {
      setReferenceError("Terjadi kesalahan saat menyimpan data.");
    } finally {
      setIsCreatingReference(false);
    }
  }

  /* Toggle Audience */

  function toggleAudience(audienceId: string) {
    const updated = selectedAudiences.includes(audienceId)
      ? selectedAudiences.filter((id) => id !== audienceId)
      : [...selectedAudiences, audienceId];

    setValue("audiences", updated, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  /* Handle Product Images */

  function handleImagesChange(nextImages: ProductImageValue[]) {
    setValue("images", nextImages, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  /* Submit Product */

  async function onSubmit(values: ProductFormValues) {
    setSubmitMessage("");
    setSubmitError(false);

    startTransition(async () => {
      try {
        const result = await createProductAction(values);

        if (!result.success) {
          setSubmitError(true);
          setSubmitMessage(result.message);
          return;
        }

        setSubmitMessage(result.message);

        router.push(basePath);
        router.refresh();
      } catch {
        setSubmitError(true);
        setSubmitMessage(
          "Terjadi kesalahan saat menyimpan produk. Silakan coba kembali."
        );
      }
    });
  }

  /* Reference Labels */

  const referenceLabels: Record<ReferenceType, string> = {
    category: "Kategori",
    audience: "Audiens",
    size: "Ukuran",
    color: "Warna",
  };

  const referencePlaceholders: Record<ReferenceType, string> = {
    category: "Contoh: T-Shirt",
    audience: "Contoh: Male",
    size: "Contoh: M",
    color: "Contoh: Black",
  };

  const referenceMaxLengths: Record<ReferenceType, number> = {
    category: 100,
    audience: 50,
    size: 30,
    color: 50,
  };

  /* Render */

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

        {/* Informasi Produk */}

        <Card>
          <CardHeader>
            <CardTitle>Informasi Produk</CardTitle>
            <CardDescription>
              Masukkan informasi dasar produk WEARLY.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">

            {/* Nama Produk */}

            <div className="space-y-2">
              <Label htmlFor="product-name">
                Nama Produk <span className="text-destructive">*</span>
              </Label>

              <Input
                id="product-name"
                {...register("name")}
                placeholder="Contoh: Oversized T-Shirt"
                maxLength={150}
                aria-invalid={!!errors.name}
              />

              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Brand */}

            <div className="space-y-2">
              <Label htmlFor="product-brand">Brand</Label>

              <Input
                id="product-brand"
                {...register("brand")}
                placeholder="Masukkan brand produk"
                maxLength={100}
                aria-invalid={!!errors.brand}
              />

              {errors.brand && (
                <p className="text-xs text-destructive">
                  {errors.brand.message}
                </p>
              )}
            </div>

            {/* Kategori */}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>
                  Kategori <span className="text-destructive">*</span>
                </Label>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => openReferenceDialog("category")}
                >
                  <Plus />
                  Tambah Kategori
                </Button>
              </div>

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
                  className="w-full"
                  aria-invalid={!!errors.categoryId}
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

            {/* Deskripsi */}

            <div className="space-y-2">
              <Label htmlFor="product-description">Deskripsi</Label>

              <textarea
                id="product-description"
                {...register("description")}
                rows={4}
                placeholder="Jelaskan detail produk..."
                className="flex min-h-24 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>

            {/* Target Audiens */}

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Label>
                  Target Audiens <span className="text-destructive">*</span>
                </Label>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => openReferenceDialog("audience")}
                >
                  <Plus />
                  Tambah Audiens
                </Button>
              </div>

              <div className="flex flex-wrap gap-3">
                {audiences.map((audience) => (
                  <Label
                    key={audience.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 font-normal transition-colors hover:bg-accent"
                  >
                    <Checkbox
                      checked={selectedAudiences.includes(audience.id)}
                      onCheckedChange={() => toggleAudience(audience.id)}
                    />
                    {audience.name}
                  </Label>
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
          <CardHeader>
            <CardTitle>Gambar Produk</CardTitle>
            <CardDescription>
              Tambahkan gambar produk dan tentukan gambar utama.
            </CardDescription>
          </CardHeader>

          <CardContent>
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
              <div className="space-y-1">
                <CardTitle>Varian Produk</CardTitle>
                <CardDescription>
                  Atur ukuran, warna, SKU, harga, dan stok.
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
                <Plus />
                Tambah Varian
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {variantFields.map((field, index) => (
              <div
                key={field.id}
                className="space-y-4 rounded-lg border p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    Varian {index + 1}
                  </h3>

                  {variantFields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title="Hapus varian"
                      aria-label={`Hapus varian ${index + 1}`}
                      className="text-destructive hover:text-destructive"
                      onClick={() => remove(index)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">

                  {/* Ukuran */}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label>
                        Ukuran <span className="text-destructive">*</span>
                      </Label>

                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => openReferenceDialog("size")}
                      >
                        <Plus />
                        Tambah
                      </Button>
                    </div>

                    <Select
                      value={variants[index]?.sizeId || null}
                      onValueChange={(value) =>
                        setValue(
                          `variants.${index}.sizeId`,
                          value ?? "",
                          {
                            shouldValidate: true,
                            shouldDirty: true,
                          }
                        )
                      }
                    >
                      <SelectTrigger
                        className="w-full"
                        aria-invalid={!!errors.variants?.[index]?.sizeId}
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
                        {errors.variants[index].sizeId.message}
                      </p>
                    )}
                  </div>

                  {/* Warna */}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label>
                        Warna <span className="text-destructive">*</span>
                      </Label>

                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => openReferenceDialog("color")}
                      >
                        <Plus />
                        Tambah
                      </Button>
                    </div>

                    <Select
                      value={variants[index]?.colorId || null}
                      onValueChange={(value) =>
                        setValue(
                          `variants.${index}.colorId`,
                          value ?? "",
                          {
                            shouldValidate: true,
                            shouldDirty: true,
                          }
                        )
                      }
                    >
                      <SelectTrigger
                        className="w-full"
                        aria-invalid={!!errors.variants?.[index]?.colorId}
                      >
                        <SelectValue placeholder="Pilih warna" />
                      </SelectTrigger>

                      <SelectContent>
                        {colors.map((color) => (
                          <SelectItem key={color.id} value={color.id}>
                            <span className="flex items-center gap-2">
                              {color.hexCode && (
                                <span
                                  className="size-3 rounded-full border"
                                  style={{ backgroundColor: color.hexCode }}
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
                        {errors.variants[index].colorId.message}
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
                      placeholder="Contoh: WRY-TSH-BLK-M"
                      maxLength={100}
                      aria-invalid={!!errors.variants?.[index]?.sku}
                    />

                    {errors.variants?.[index]?.sku && (
                      <p className="text-xs text-destructive">
                        {errors.variants[index].sku.message}
                      </p>
                    )}
                  </div>

                  {/* Harga */}

                  <div className="space-y-2">
                    <Label htmlFor={`variant-price-${index}`}>
                      Harga <span className="text-destructive">*</span>
                    </Label>

                    <div className="flex overflow-hidden rounded-lg border border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                      <span className="flex items-center border-r bg-muted px-3 text-sm text-muted-foreground">
                        Rp
                      </span>

                      <Input
                        id={`variant-price-${index}`}
                        {...register(`variants.${index}.price`)}
                        type="text"
                        inputMode="numeric"
                        value={formatRupiah(variants[index]?.price ?? "")}
                        onChange={(event) => {
                          const value = event.target.value.replace(/\D/g, "");

                          setValue(`variants.${index}.price`, value, {
                            shouldValidate: true,
                            shouldDirty: true,
                          });
                        }}
                        placeholder="150.000"
                        aria-invalid={!!errors.variants?.[index]?.price}
                        className="rounded-none border-0 shadow-none focus-visible:ring-0"
                      />
                    </div>

                    {errors.variants?.[index]?.price && (
                      <p className="text-xs text-destructive">
                        {errors.variants[index].price.message}
                      </p>
                    )}
                  </div>

                  {/* Stok */}

                  <div className="space-y-2">
                    <Label htmlFor={`variant-stock-${index}`}>
                      Stok <span className="text-destructive">*</span>
                    </Label>

                    <Input
                      id={`variant-stock-${index}`}
                      {...register(`variants.${index}.stockQuantity`)}
                      type="number"
                      min="0"
                      step="1"
                      placeholder="0"
                      aria-invalid={
                        !!errors.variants?.[index]?.stockQuantity
                      }
                    />

                    {errors.variants?.[index]?.stockQuantity && (
                      <p className="text-xs text-destructive">
                        {errors.variants[index].stockQuantity.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}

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
              Tentukan status awal produk.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <RadioGroup
              value={selectedStatus}
              onValueChange={(value) =>
                setValue("status", value as "DRAFT" | "ACTIVE", {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
              className="grid gap-3 sm:grid-cols-2"
            >
              <Label
                htmlFor="status-draft"
                className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 font-normal transition-colors hover:bg-accent"
              >
                <RadioGroupItem
                  value="DRAFT"
                  id="status-draft"
                  className="mt-0.5"
                />

                <div>
                  <p className="text-sm font-medium">Draft</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Produk belum ditampilkan kepada pelanggan.
                  </p>
                </div>
              </Label>

              <Label
                htmlFor="status-active"
                className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 font-normal transition-colors hover:bg-accent"
              >
                <RadioGroupItem
                  value="ACTIVE"
                  id="status-active"
                  className="mt-0.5"
                />

                <div>
                  <p className="text-sm font-medium">Active</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Produk siap ditampilkan di katalog.
                  </p>
                </div>
              </Label>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Form Actions */}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(basePath)}
          >
            <ArrowLeft />
            Batal
          </Button>

          <Button type="submit" disabled={isPending}>
            <Save />
            {isPending ? "Menyimpan..." : "Simpan Produk"}
          </Button>
        </div>

        {/* Submit Message */}

        {submitMessage && (
          <div
            role="status"
            className={`rounded-lg border p-3 text-sm ${
              submitError
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-green-200 bg-green-50 text-green-800"
            }`}
          >
            {submitMessage}
          </div>
        )}
      </form>

      {/* Dialog Tambah Master Data */}

      <Dialog
        open={referenceType !== null}
        onOpenChange={(open) => {
          if (!open && !isCreatingReference) {
            setReferenceType(null);
          }
        }}
      >
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Tambah {referenceType ? referenceLabels[referenceType] : ""}
            </DialogTitle>

            <DialogDescription>
              Masukkan data baru untuk pilihan produk WEARLY.
            </DialogDescription>
          </DialogHeader>

          {referenceType && (
            <div className="space-y-4">

              {/* Nama Master Data */}

              <div className="space-y-2">
                <Label htmlFor="reference-name">
                  Nama {referenceLabels[referenceType]}
                </Label>

                <Input
                  id="reference-name"
                  autoFocus
                  value={referenceName}
                  onChange={(event) =>
                    setReferenceName(event.target.value)
                  }
                  placeholder={referencePlaceholders[referenceType]}
                  maxLength={referenceMaxLengths[referenceType]}
                  disabled={isCreatingReference}
                />
              </div>

              {/* Kode Warna */}

              {referenceType === "color" && (
                <div className="space-y-2">
                  <Label htmlFor="reference-hex">
                    Kode Warna (HEX)
                  </Label>

                  <div className="flex gap-3">
                    <Input
                      type="color"
                      value={
                        /^#[0-9A-Fa-f]{6}$/.test(referenceHexCode)
                          ? referenceHexCode
                          : "#000000"
                      }
                      onChange={(event) =>
                        setReferenceHexCode(event.target.value)
                      }
                      disabled={isCreatingReference}
                      className="h-10 w-14 cursor-pointer p-1"
                    />

                    <Input
                      id="reference-hex"
                      value={referenceHexCode}
                      onChange={(event) =>
                        setReferenceHexCode(event.target.value)
                      }
                      maxLength={7}
                      disabled={isCreatingReference}
                      className="uppercase"
                    />
                  </div>

                  {referenceHexCode &&
                    !/^#[0-9A-Fa-f]{6}$/.test(referenceHexCode) && (
                      <p className="text-xs text-destructive">
                        Format HEX harus seperti #000000.
                      </p>
                    )}
                </div>
              )}

              {/* Error */}

              {referenceError && (
                <p role="alert" className="text-sm text-destructive">
                  {referenceError}
                </p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isCreatingReference}
              onClick={() => setReferenceType(null)}
            >
              Batal
            </Button>

            <Button
              type="button"
              disabled={
                isCreatingReference ||
                !referenceName.trim() ||
                (referenceType === "color" &&
                  !/^#[0-9A-Fa-f]{6}$/.test(referenceHexCode))
              }
              onClick={handleCreateReference}
            >
              <Save />
              {isCreatingReference ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
