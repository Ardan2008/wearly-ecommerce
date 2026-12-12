"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Label } from "@/components/ui/label";

const API_BASE =
  "https://www.emsifa.com/api-wilayah-indonesia/v2";

type RegionOption = {
  id: string;
  name: string;
  postal_code?: string;
};

type RegionResponse = {
  data: RegionOption[];
};

type RegionValues = {
  province: string;
  city: string;
  district: string;
  village: string;
  postalCode: string;
};

type RegionSelectsProps = {
  initialProvince: string;
  initialCity: string;
  initialDistrict: string;
  initialVillage: string;
  onChange: (values: Partial<RegionValues>) => void;
  disabled?: boolean;
};

async function fetchRegions(endpoint: string): Promise<RegionOption[]> {
  const response = await fetch(`${API_BASE}/${endpoint}.json`);

  if (!response.ok) {
    throw new Error("Gagal mengambil data wilayah.");
  }

  const result = (await response.json()) as RegionResponse;

  return result.data ?? [];
}

function findRegion(
  regions: RegionOption[],
  name: string
): RegionOption | undefined {
  return regions.find(
    (region) =>
      region.name.trim().toLowerCase() === name.trim().toLowerCase()
  );
}

export function RegionSelects({
  initialProvince,
  initialCity,
  initialDistrict,
  initialVillage,
  onChange,
  disabled = false,
}: RegionSelectsProps) {
  const [provinces, setProvinces] = useState<RegionOption[]>([]);
  const [cities, setCities] = useState<RegionOption[]>([]);
  const [districts, setDistricts] = useState<RegionOption[]>([]);
  const [villages, setVillages] = useState<RegionOption[]>([]);

  const [provinceId, setProvinceId] = useState("");
  const [cityId, setCityId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [villageId, setVillageId] = useState("");

  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Mengambil provinsi dan memulihkan pilihan saat mode edit.
  useEffect(() => {
    let cancelled = false;

    async function initializeRegions() {
      try {
        setLoadingProvinces(true);

        const provinceData = await fetchRegions("provinces");

        if (cancelled) return;

        setProvinces(provinceData);

        const selectedProvince = findRegion(
          provinceData,
          initialProvince
        );

        if (!selectedProvince) return;

        setProvinceId(selectedProvince.id);

        setLoadingCities(true);

        const cityData = await fetchRegions(
          `regencies/${selectedProvince.id}`
        );

        if (cancelled) return;

        setCities(cityData);

        const selectedCity = findRegion(cityData, initialCity);

        if (!selectedCity) return;

        setCityId(selectedCity.id);

        setLoadingDistricts(true);

        const districtData = await fetchRegions(
          `districts/${selectedCity.id}`
        );

        if (cancelled) return;

        setDistricts(districtData);

        const selectedDistrict = findRegion(
          districtData,
          initialDistrict
        );

        if (!selectedDistrict) return;

        setDistrictId(selectedDistrict.id);

        setLoadingVillages(true);

        const villageData = await fetchRegions(
          `villages/${selectedDistrict.id}`
        );

        if (cancelled) return;

        setVillages(villageData);

        const selectedVillage = findRegion(
          villageData,
          initialVillage
        );

        if (selectedVillage) {
          setVillageId(selectedVillage.id);
        }
      } catch {
        if (!cancelled) {
          toast.error(
            "Data wilayah gagal dimuat. Periksa koneksi internet."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingProvinces(false);
          setLoadingCities(false);
          setLoadingDistricts(false);
          setLoadingVillages(false);
        }
      }
    }

    initializeRegions();

    return () => {
      cancelled = true;
    };
  }, [
    initialProvince,
    initialCity,
    initialDistrict,
    initialVillage,
  ]);

  async function handleProvinceChange(value: string) {
    const selected = provinces.find((item) => item.id === value);

    setProvinceId(value);
    setCityId("");
    setDistrictId("");
    setVillageId("");

    setCities([]);
    setDistricts([]);
    setVillages([]);

    onChangeRef.current({
      province: selected?.name ?? "",
      city: "",
      district: "",
      village: "",
      postalCode: "",
    });

    if (!selected) return;

    try {
      setLoadingCities(true);

      const data = await fetchRegions(`regencies/${selected.id}`);

      setCities(data);
    } catch {
      toast.error("Gagal memuat kota/kabupaten.");
    } finally {
      setLoadingCities(false);
    }
  }

  async function handleCityChange(value: string) {
    const selected = cities.find((item) => item.id === value);

    setCityId(value);
    setDistrictId("");
    setVillageId("");

    setDistricts([]);
    setVillages([]);

    onChangeRef.current({
      city: selected?.name ?? "",
      district: "",
      village: "",
      postalCode: "",
    });

    if (!selected) return;

    try {
      setLoadingDistricts(true);

      const data = await fetchRegions(`districts/${selected.id}`);

      setDistricts(data);
    } catch {
      toast.error("Gagal memuat kecamatan.");
    } finally {
      setLoadingDistricts(false);
    }
  }

  async function handleDistrictChange(value: string) {
    const selected = districts.find((item) => item.id === value);

    setDistrictId(value);
    setVillageId("");
    setVillages([]);

    onChangeRef.current({
      district: selected?.name ?? "",
      village: "",
      postalCode: "",
    });

    if (!selected) return;

    try {
      setLoadingVillages(true);

      const data = await fetchRegions(`villages/${selected.id}`);

      setVillages(data);
    } catch {
      toast.error("Gagal memuat desa/kelurahan.");
    } finally {
      setLoadingVillages(false);
    }
  }

  function handleVillageChange(value: string) {
    const selected = villages.find((item) => item.id === value);

    setVillageId(value);

    onChangeRef.current({
      village: selected?.name ?? "",
      postalCode: selected?.postal_code ?? "",
    });
  }

  function renderLoading(loading: boolean) {
    if (!loading) return null;

    return (
      <LoaderCircle className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
    );
  }

  const selectClassName =
    "flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="province">Provinsi</Label>

        <div className="relative">
          <select
            id="province"
            value={provinceId}
            onChange={(event) =>
              handleProvinceChange(event.target.value)
            }
            disabled={disabled || loadingProvinces}
            required
            className={selectClassName}
          >
            <option value="">
              {loadingProvinces
                ? "Memuat provinsi..."
                : "Pilih provinsi"}
            </option>

            {provinces.map((province) => (
              <option key={province.id} value={province.id}>
                {province.name}
              </option>
            ))}
          </select>

          {renderLoading(loadingProvinces)}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="city">Kota / Kabupaten</Label>

        <div className="relative">
          <select
            id="city"
            value={cityId}
            onChange={(event) =>
              handleCityChange(event.target.value)
            }
            disabled={
              disabled || !provinceId || loadingCities
            }
            required
            className={selectClassName}
          >
            <option value="">
              {loadingCities
                ? "Memuat kota/kabupaten..."
                : "Pilih kota/kabupaten"}
            </option>

            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>

          {renderLoading(loadingCities)}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="district">Kecamatan</Label>

        <div className="relative">
          <select
            id="district"
            value={districtId}
            onChange={(event) =>
              handleDistrictChange(event.target.value)
            }
            disabled={
              disabled || !cityId || loadingDistricts
            }
            required
            className={selectClassName}
          >
            <option value="">
              {loadingDistricts
                ? "Memuat kecamatan..."
                : "Pilih kecamatan"}
            </option>

            {districts.map((district) => (
              <option key={district.id} value={district.id}>
                {district.name}
              </option>
            ))}
          </select>

          {renderLoading(loadingDistricts)}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="village">Desa / Kelurahan</Label>

        <div className="relative">
          <select
            id="village"
            value={villageId}
            onChange={(event) =>
              handleVillageChange(event.target.value)
            }
            disabled={
              disabled || !districtId || loadingVillages
            }
            required
            className={selectClassName}
          >
            <option value="">
              {loadingVillages
                ? "Memuat desa/kelurahan..."
                : "Pilih desa/kelurahan"}
            </option>

            {villages.map((village) => (
              <option key={village.id} value={village.id}>
                {village.name}
              </option>
            ))}
          </select>

          {renderLoading(loadingVillages)}
        </div>
      </div>
    </div>
  );
}
