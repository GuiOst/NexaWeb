import { Photo } from "../types/database";

type PhotoModalProps = {
  photo: (Photo & { previewUrl: string | null }) | null;
  onClose: () => void;
};

export function PhotoModal({ photo, onClose }: PhotoModalProps) {
  if (!photo) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl overflow-hidden rounded-[2rem] border border-white/10 bg-base">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-full bg-black/50 px-4 py-2 text-xs uppercase tracking-[0.2em] text-white"
        >
          Fechar
        </button>
        <img
          src={photo.previewUrl ?? ""}
          alt={photo.title}
          className="max-h-[80vh] w-full object-cover"
        />
      </div>
    </div>
  );
}
