import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { env } from "../lib/env";
import { Order, Photo, Purchase } from "../types/database";

type OwnedPhoto = Purchase & { signedUrl: string | null };
type RawOrderPhoto = {
  id: string;
  photo_id: string;
  created_at: string;
  photo: Photo | Photo[] | null;
  order: Order | Order[] | null;
};

function isMissingOrdersInfra(message?: string) {
  return (
    message?.includes("public.order_photos") ||
    message?.includes("public.orders") ||
    message?.includes("schema cache")
  );
}

export function usePurchases(userId?: string) {
  const [purchases, setPurchases] = useState<OwnedPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPurchases() {
      if (!userId) {
        setPurchases([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      const { data, error: queryError } = await supabase
        .from("order_photos")
        .select(
          "id, photo_id, created_at, photo:photos(*), order:orders(id, user_id, plan_type, total_amount_cents, photo_count, created_at)",
        )
        .order("created_at", { ascending: false });

      if (!active) {
        return;
      }

      if (queryError && isMissingOrdersInfra(queryError.message)) {
        const { data: legacyData, error: legacyError } = await supabase
          .from("purchases")
          .select("*, photo:photos(*)")
          .order("created_at", { ascending: false });

        if (legacyError) {
          setError(legacyError.message);
          setLoading(false);
          return;
        }

        const legacyRows =
          (legacyData as Array<Purchase & { photo: Photo }> | null) ?? [];
        const legacyWithUrls = await Promise.all(
          legacyRows.map(async (purchase) => {
            const { data: signed } = await supabase.storage
              .from(env.originalBucket)
              .createSignedUrl(purchase.photo.original_path, 60 * 30);

            return {
              ...purchase,
              signedUrl: signed?.signedUrl ?? null,
            };
          }),
        );

        if (!active) {
          return;
        }

        setPurchases(legacyWithUrls);
        setError(null);
        setLoading(false);
        return;
      }

      if (queryError) {
        setError(queryError.message);
        setLoading(false);
        return;
      }

      const rows = ((data as RawOrderPhoto[] | null) ?? []).flatMap((item) => {
        const photo = Array.isArray(item.photo) ? item.photo[0] : item.photo;
        const order = Array.isArray(item.order) ? item.order[0] : item.order;

        if (!photo || !order) {
          return [];
        }

        return [{ ...item, photo, order }];
      });
      const withUrls = await Promise.all(
        rows.map(async (item) => {
          const { data: signed } = await supabase.storage
            .from(env.originalBucket)
            .createSignedUrl(item.photo.original_path, 60 * 30);

          return {
            id: item.id,
            user_id: item.order.user_id,
            photo_id: item.photo_id,
            plan_type: item.order.plan_type,
            amount_cents: item.order.total_amount_cents,
            created_at: item.order.created_at,
            photo: item.photo,
            signedUrl: signed?.signedUrl ?? null,
          } satisfies Purchase & { signedUrl: string | null };
        }),
      );

      if (!active) {
        return;
      }

      setPurchases(withUrls);
      setError(null);
      setLoading(false);
    }

    void loadPurchases();

    return () => {
      active = false;
    };
  }, [userId]);

  return { purchases, loading, error };
}
