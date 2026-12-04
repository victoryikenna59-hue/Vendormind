import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { RenterProductRow, RenterRow } from "@/lib/types";
import { Product } from "@/data/products";

export interface MarketplaceProduct extends Product {
  storeSlug: string;
  storeName: string;
  renterId: string;
}

function rowToMarketplaceProduct(
  row: RenterProductRow,
  renter: { id: string; store_name: string; store_slug: string | null }
): MarketplaceProduct {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    category: row.category,
    image: row.image ?? "",
    description: row.description ?? "",
    specs: row.specs ?? [],
    stock: row.stock ?? 0,
    storeSlug: renter.store_slug ?? renter.id,
    storeName: renter.store_name,
    renterId: renter.id,
  };
}

export function useAllProducts() {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);

    const { data: renters } = await supabase
      .from("renters")
      .select("id, store_name, store_slug, access_granted")
      .eq("access_granted", true)
      .order("created_at", { ascending: true });

    if (!renters || renters.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }

    const renterMap = new Map<string, { id: string; store_name: string; store_slug: string | null }>();
    (renters as Pick<RenterRow, "id" | "store_name" | "store_slug" | "access_granted">[]).forEach((r) => {
      renterMap.set(r.id, { id: r.id, store_name: r.store_name, store_slug: r.store_slug });
    });

    const renterIds = Array.from(renterMap.keys());
    const { data: rows } = await supabase
      .from("renter_products")
      .select("*")
      .in("renter_id", renterIds)
      .eq("active", true)
      .order("created_at", { ascending: false });

    const marketplaceProducts: MarketplaceProduct[] = [];
    (rows ?? []).forEach((row: RenterProductRow) => {
      const renter = renterMap.get(row.renter_id);
      if (renter) {
        marketplaceProducts.push(rowToMarketplaceProduct(row, renter));
      }
    });

    setProducts(marketplaceProducts);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
    const handler = () => fetchAll();
    window.addEventListener("vendormind:products-changed", handler);
    return () => window.removeEventListener("vendormind:products-changed", handler);
  }, [fetchAll]);

  return { products, loading, refetch: fetchAll };
}
