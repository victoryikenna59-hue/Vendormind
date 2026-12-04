import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { RenterProductRow, RenterRow } from "@/lib/types";
import { Product } from "@/data/products";
import { StoreInfo, DiscountRules } from "@/lib/salesAgent";

function rowToProduct(row: RenterProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    category: row.category,
    image: row.image ?? "",
    description: row.description ?? "",
    specs: row.specs ?? [],
    stock: row.stock ?? 0,
  };
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
 .replace(/^-+|-+$/g, "");
}

/**
 * Fetches products for a specific renter.
 * If `storeSlug` is provided, fetches that renter's products by slug.
 * If omitted, fetches the first approved renter (fallback for the default landing).
 */
export function useRenterProducts(storeSlug?: string) {
  const [products, setProducts] = useState<Product[]>([]);
  const [storeName, setStoreName] = useState<string>("VendorMind");
  const [storeInfo, setStoreInfo] = useState<StoreInfo>({ storeName: "VendorMind", storeAddress: null, deliveryPolicy: null });
  const [discountRules, setDiscountRules] = useState<DiscountRules | null>(null);
  const [renterId, setRenterId] = useState<string | null>(null);
  const [businessCategory, setBusinessCategory] = useState<string>("");
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);
  const [renterEmail, setRenterEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setNotFound(false);

    let renter: Pick<RenterRow, "id" | "store_name" | "store_address" | "business_category" | "delivery_policy" | "whatsapp_number" | "email" | "phone" | "max_discount_percent" | "promo_code" | "promo_discount_percent" | "min_order_value" | "bulk_discount_threshold" | "bulk_discount_percent" | "student_discount_percent" | "subscription_end" | "trial_ends_at" | "access_fee_paid"> | null = null;

    if (storeSlug) {
      const { data } = await supabase
        .from("renters")
        .select("id, store_name, store_address, business_category, delivery_policy, access_granted, whatsapp_number, email, phone, max_discount_percent, promo_code, promo_discount_percent, min_order_value, bulk_discount_threshold, bulk_discount_percent, student_discount_percent, subscription_end, trial_ends_at, access_fee_paid")
        .eq("store_slug", storeSlug)
        .maybeSingle();

      if (!data || !data.access_granted) {
        setProducts([]);
        setStoreName("VendorMind");
        setStoreInfo({ storeName: "VendorMind", storeAddress: null, deliveryPolicy: null });
        setDiscountRules(null);
        setRenterId(null);
        setBusinessCategory("");
        setNotFound(true);
        setLoading(false);
        return;
      }
      renter = data;
    } else {
      const { data } = await supabase
        .from("renters")
        .select("id, store_name, store_address, business_category, delivery_policy, access_granted, whatsapp_number, email, phone, max_discount_percent, promo_code, promo_discount_percent, min_order_value, bulk_discount_threshold, bulk_discount_percent, student_discount_percent, subscription_end, trial_ends_at, access_fee_paid")
        .eq("access_granted", true)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (!data) {
        setProducts([]);
        setStoreName("VendorMind");
        setStoreInfo({ storeName: "VendorMind", storeAddress: null, deliveryPolicy: null });
        setDiscountRules(null);
        setRenterId(null);
        setBusinessCategory("");
        setLoading(false);
        return;
      }
      renter = data;
    }

    const isTrialMode = !renter.access_fee_paid && renter.trial_ends_at != null;
    const isExpiredTrial = isTrialMode && new Date(renter.trial_ends_at!).getTime() < Date.now();
    const isExpiredPlan = !!renter.access_fee_paid && renter.subscription_end != null && new Date(renter.subscription_end).getTime() < Date.now();

    if (isExpiredTrial || isExpiredPlan) {
      setProducts([]);
      setStoreName("VendorMind");
      setStoreInfo({ storeName: "VendorMind", storeAddress: null, deliveryPolicy: null });
      setDiscountRules(null);
      setRenterId(null);
      setBusinessCategory("");
      setWhatsappNumber(null);
      setRenterEmail(null);
      setExpired(true);
      setLoading(false);
      return;
    }

    setExpired(false);
    setStoreName(renter.store_name);
    setBusinessCategory(renter.business_category);
    setWhatsappNumber(renter.whatsapp_number ?? null);
    setRenterEmail(renter.email ?? null);
    setStoreInfo({
      storeName: renter.store_name,
      storeAddress: renter.store_address ?? null,
      deliveryPolicy: renter.delivery_policy ?? null,
    });
    setDiscountRules({
      maxDiscountPercent: renter.max_discount_percent ?? 10,
      promoCode: renter.promo_code ?? null,
      promoDiscountPercent: renter.promo_discount_percent ?? 0,
      minOrderValue: renter.min_order_value ?? 0,
      bulkDiscountThreshold: renter.bulk_discount_threshold ?? 0,
      bulkDiscountPercent: renter.bulk_discount_percent ?? 0,
      studentDiscountPercent: renter.student_discount_percent ?? 0,
    });
    setRenterId(renter.id);

    const { data: rows } = await supabase
      .from("renter_products")
      .select("*")
      .eq("renter_id", renter.id)
      .eq("active", true)
      .order("created_at", { ascending: false });

    setProducts((rows ?? []).map((r: RenterProductRow) => rowToProduct(r)));
    setLoading(false);
  }, [storeSlug]);

  useEffect(() => {
    fetchProducts();
    const handler = () => fetchProducts();
    window.addEventListener("vendormind:products-changed", handler);
    return () => window.removeEventListener("vendormind:products-changed", handler);
  }, [fetchProducts]);

  return { products, storeName, storeInfo, businessCategory, whatsappNumber, renterEmail, discountRules, renterId, loading, expired, notFound, refetch: fetchProducts };
}

export { slugify };
