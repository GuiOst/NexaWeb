export type PlanType =
  | "soft"
  | "hard"
  | "impressao"
  | "pack_10_hard"
  | "pack_10_impressao";
export type PhotoVisibility = "public" | "authenticated" | "restricted";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  is_admin: boolean;
  created_at?: string;
};

export type PhotoAccessGrant = {
  id: string;
  photo_id: string;
  user_id: string;
  created_at: string;
};

export type Photo = {
  id: string;
  title: string;
  description: string | null;
  preview_path: string;
  original_path: string;
  visibility: PhotoVisibility;
  created_by: string | null;
  available: boolean;
  created_at: string;
  photo_access_grants?: Array<Pick<PhotoAccessGrant, "user_id">>;
};

export type Purchase = {
  id: string;
  user_id: string;
  photo_id: string;
  plan_type: PlanType;
  amount_cents: number;
  created_at: string;
  photo?: Photo;
};

export type Order = {
  id: string;
  user_id: string;
  plan_type: PlanType;
  total_amount_cents: number;
  photo_count: number;
  created_at: string;
};

export type OrderPhoto = {
  id: string;
  order_id: string;
  photo_id: string;
  created_at: string;
  photo?: Photo;
  order?: Order;
};
