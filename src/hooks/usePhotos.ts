import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { env } from "../lib/env";
import { Photo } from "../types/database";

export type GalleryPhoto = Photo & {
  previewUrl: string | null;
  hasDirectAccess: boolean;
  isPurchased: boolean;
  isExclusiveForUser: boolean;
  isGeneralGallery: boolean;
};

function isMissingOrdersInfra(message?: string) {
  return (
    message?.includes("public.order_photos") ||
    message?.includes("public.orders") ||
    message?.includes("schema cache")
  );
}

export function usePhotos(userId?: string) {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPhotos() {
      setLoading(true);
      const { data, error: queryError } = await supabase
        .from("photos")
        .select("*, photo_access_grants(user_id)")
        .eq("available", true)
        .order("created_at", { ascending: false });

      if (!active) {
        return;
      }

      if (queryError) {
        setError(queryError.message);
        setLoading(false);
        return;
      }

      let purchasedPhotoIds = new Set<string>();

      if (userId) {
        const { data: orders, error: ordersError } = await supabase
          .from("orders")
          .select("id")
          .eq("user_id", userId);

        if (ordersError && isMissingOrdersInfra(ordersError.message)) {
          const { data: purchases } = await supabase
            .from("purchases")
            .select("photo_id")
            .eq("user_id", userId);

          purchasedPhotoIds = new Set(
            ((purchases as Array<{ photo_id: string }> | null) ?? []).map(
              (purchase) => purchase.photo_id,
            ),
          );
        } else {
          const orderIds = ((orders as Array<{ id: string }> | null) ?? []).map(
            (order) => order.id,
          );

          let orderedPhotoIds: string[] = [];

          if (orderIds.length > 0) {
            const { data: orderPhotos, error: orderPhotosError } = await supabase
              .from("order_photos")
              .select("photo_id")
              .in("order_id", orderIds);

            if (orderPhotosError && isMissingOrdersInfra(orderPhotosError.message)) {
              const { data: purchases } = await supabase
                .from("purchases")
                .select("photo_id")
                .eq("user_id", userId);

              purchasedPhotoIds = new Set(
                ((purchases as Array<{ photo_id: string }> | null) ?? []).map(
                  (purchase) => purchase.photo_id,
                ),
              );
            } else {
              orderedPhotoIds = (
                (orderPhotos as Array<{ photo_id: string }> | null) ?? []
              ).map((photo) => photo.photo_id);

              purchasedPhotoIds = new Set(orderedPhotoIds);
            }
          }
        }
      }

      const rows = (data as Photo[]).map(async (photo) => {
        const { data: signed } = await supabase.storage
          .from(env.previewBucket)
          .createSignedUrl(photo.preview_path, 60 * 30);

        const hasDirectAccess =
          photo.visibility === "restricted"
            ? (photo.photo_access_grants ?? []).some(
                (grant) => grant.user_id === userId,
              )
            : photo.visibility === "authenticated";
        const isExclusiveForUser =
          photo.visibility === "restricted" &&
          ((photo.photo_access_grants ?? []).some(
            (grant) => grant.user_id === userId,
          ) ||
            photo.created_by === userId);

        return {
          ...photo,
          previewUrl: signed?.signedUrl ?? null,
          hasDirectAccess,
          isPurchased: purchasedPhotoIds.has(photo.id),
          isExclusiveForUser,
          isGeneralGallery: photo.visibility !== "restricted",
        };
      });

      const mapped = await Promise.all(rows);
      const accessiblePhotos = mapped.filter((photo) => photo.previewUrl);

      if (!active) {
        return;
      }

      setPhotos(accessiblePhotos);
      setError(null);
      setLoading(false);
    }

    void loadPhotos();

    return () => {
      active = false;
    };
  }, [userId]);

  return { photos, loading, error };
}
