const requiredEnv = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"] as const;

for (const key of requiredEnv) {
  if (!import.meta.env[key]) {
    console.warn(`Variavel de ambiente ausente: ${key}`);
  }
}

export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? "",
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? "",
  previewBucket: import.meta.env.VITE_PUBLIC_PREVIEW_BUCKET ?? "photo-previews",
  originalBucket:
    import.meta.env.VITE_PRIVATE_ORIGINAL_BUCKET ?? "photo-originals",
};
