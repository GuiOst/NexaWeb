import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PhotoCard } from "../components/PhotoCard";
import { PhotoModal } from "../components/PhotoModal";
import { SectionHeader } from "../components/SectionHeader";
import { usePhotos } from "../hooks/usePhotos";
import { findPlan, plans } from "../lib/plans";
import { useCart } from "../providers/CartProvider";
import { useAuth } from "../providers/AuthProvider";

type GalleryFilter = "all" | "mine" | "purchased";

export function GalleryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { photos, loading, error } = usePhotos(user?.id);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const activePlanId = searchParams.get("plan");
  const activePlan =
    plans.find((plan) => plan.id === activePlanId) ?? null;
  const requiredCount = activePlanId?.startsWith("pack_10") ? 10 : 1;
  const selectionReady = selectedIds.length === requiredCount;

  const filteredPhotos = useMemo(() => {
    if (!user) {
      return photos;
    }

    if (filter === "all") {
      return photos.filter((photo) => photo.isGeneralGallery);
    }

    if (filter === "mine") {
      return photos.filter((photo) => photo.isExclusiveForUser);
    }

    return photos.filter((photo) => photo.isPurchased);
  }, [filter, photos, user]);
  const selectedPhoto =
    filteredPhotos.find((photo) => photo.id === selectedPhotoId) ?? null;

  useEffect(() => {
    setSelectedIds([]);
  }, [activePlanId]);

  function handleSelectPhoto(photoId: string) {
    if (!activePlan) {
      return;
    }

    setSelectedIds((current) => {
      const exists = current.includes(photoId);

      if (exists) {
        return current.filter((id) => id !== photoId);
      }

      if (requiredCount === 1) {
        return [photoId];
      }

      if (current.length >= requiredCount) {
        return current;
      }

      return [...current, photoId];
    });
  }

  function handleCancelSelection() {
    setSelectedIds([]);
    setSearchParams({});
  }

  function handleConfirmSelection() {
    if (!activePlan || !selectionReady) {
      return;
    }

    const chosenPhotos = filteredPhotos
      .filter((photo) => selectedIds.includes(photo.id))
      .map((photo) => ({
        id: photo.id,
        title: photo.title,
        previewUrl: photo.previewUrl,
      }));

    addItem(activePlan.id, chosenPhotos);
    setSelectedIds([]);
    navigate("/carrinho");
  }

  return (
    <section className="section-shell py-8">
      <SectionHeader
        eyebrow="Galeria"
        title="Descubra, visualize e selecione fotos com um fluxo pensado para decidir rapido"
        description={
          user
            ? "Com a sua conta conectada, a NexaWeb mostra tudo o que esta disponivel para voce, separando fotos gerais, exclusivas e ja liberadas em filtros claros."
            : "Sem login, voce navega apenas pelo que e publico. Ao entrar, a plataforma revela novos conteudos conforme o seu nivel de acesso."
        }
      />

      {activePlan ? (
        <div className="glass-panel mb-8 rounded-[2rem] p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-gold">
                Selecao ativa
              </p>
              <h2 className="mt-3 text-2xl font-semibold text-white">
                {activePlan.name}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-mist">
                Clique diretamente sobre a foto para marcar sua escolha. Se
                quiser conferir melhor o enquadramento antes de decidir, use o
                preview e finalize quando a selecao estiver completa.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-gold/20 bg-gold/10 px-5 py-4">
              <p className="text-sm font-medium text-white">
                {selectedIds.length} de {requiredCount} selecionada(s)
              </p>
              <p className="mt-1 text-sm text-mist">
                {findPlan(activePlan.id).priceLabel}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {user ? (
        <div className="mb-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-full px-5 py-3 text-sm font-medium transition ${
              filter === "all"
                ? "bg-coral text-white"
                : "border border-white/10 bg-white/5 text-mist hover:text-white"
            }`}
          >
            Tudo o que posso ver
          </button>
          <button
            type="button"
            onClick={() => setFilter("mine")}
            className={`rounded-full px-5 py-3 text-sm font-medium transition ${
              filter === "mine"
                ? "bg-coral text-white"
                : "border border-white/10 bg-white/5 text-mist hover:text-white"
            }`}
          >
            Somente minhas
          </button>
          <button
            type="button"
            onClick={() => setFilter("purchased")}
            className={`rounded-full px-5 py-3 text-sm font-medium transition ${
              filter === "purchased"
                ? "bg-coral text-white"
                : "border border-white/10 bg-white/5 text-mist hover:text-white"
            }`}
          >
            Liberadas
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="glass-panel rounded-[2rem] p-10 text-center text-mist">
          Carregando acervo e acessos da sua galeria...
        </div>
      ) : null}

      {error ? (
        <div className="glass-panel rounded-[2rem] p-10 text-center text-red-200">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {filteredPhotos.map((photo) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            onExpand={() => setSelectedPhotoId(photo.id)}
            mode={activePlan ? "select" : "browse"}
            selected={selectedIds.includes(photo.id)}
            selectedPlan={activePlan?.id ?? null}
            onSelect={() => handleSelectPhoto(photo.id)}
          />
        ))}
      </div>

      {!loading && filteredPhotos.length === 0 ? (
        <div className="glass-panel mt-6 rounded-[2rem] p-10 text-center text-mist">
          Nenhuma foto apareceu nesse filtro. Tente outro modo de visualizacao ou aguarde novas liberacoes.
        </div>
      ) : null}

      <PhotoModal
        photo={selectedPhoto}
        onClose={() => setSelectedPhotoId(null)}
      />

      {activePlan ? (
        <div className="sticky bottom-4 mt-8">
          <div className="glass-panel flex flex-col gap-4 rounded-[2rem] border border-coral/40 p-5 shadow-glow lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-medium text-white">
                {activePlan.name} em selecao
              </p>
              <p className="mt-1 text-sm text-mist">
                {requiredCount === 1
                  ? "Selecione 1 foto e confirme para enviar ao carrinho."
                  : `Selecione ${requiredCount} fotos e confirme para montar seu pack.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCancelSelection}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmSelection}
                disabled={!selectionReady}
                className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                Confirmar e ir para o carrinho
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
