import { useNavigate } from "react-router-dom";
import { findPlan } from "../lib/plans";
import { Photo, PlanType } from "../types/database";

type PhotoCardProps = {
  photo: Photo & { previewUrl: string | null };
  onExpand: () => void;
  mode?: "browse" | "select";
  selected?: boolean;
  selectedPlan?: PlanType | null;
  onSelect?: () => void;
};

export function PhotoCard({
  photo,
  onExpand,
  mode = "browse",
  selected = false,
  selectedPlan = null,
  onSelect,
}: PhotoCardProps) {
  const navigate = useNavigate();
  const plan = selectedPlan ? findPlan(selectedPlan) : null;

  return (
    <article
      className={`glass-panel card-hover overflow-hidden rounded-[2rem] border-2 ${
        selected ? "border-coral shadow-glow" : "border-white/10"
      }`}
    >
      <button
        type="button"
        onClick={mode === "select" ? onSelect : onExpand}
        className="relative block w-full"
      >
        <img
          src={photo.previewUrl ?? ""}
          alt={photo.title}
          className="h-72 w-full object-cover"
        />
        {selected ? (
          <span className="absolute left-4 top-4 rounded-full bg-coral px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-white">
            Selecionada
          </span>
        ) : null}
      </button>
      <div className="space-y-4 p-5">
        <div>
          <h3 className="text-xl font-semibold text-white">{photo.title}</h3>
          <p className="mt-2 text-sm leading-7 text-mist">
            {photo.description ?? "Foto premium pronta para compra e download."}
          </p>
        </div>

        {mode === "select" && plan ? (
          <div className="rounded-2xl border border-gold/15 bg-gold/10 px-4 py-3">
            <p className="text-sm font-medium text-white">{plan.name}</p>
            <p className="mt-1 text-sm text-mist">{plan.description}</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-sm text-mist">
              Escolha um plano para abrir o fluxo de selecao e enviar esta foto
              direto para o carrinho NexaWeb.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <button type="button" onClick={onExpand} className="btn-secondary">
            Preview
          </button>
          {mode === "select" ? (
            <button
              type="button"
              onClick={onSelect}
              className={`btn-primary ${
                selected ? "bg-[#d95a3d] hover:bg-[#d95a3d]" : ""
              }`}
            >
              {selected ? "Selecionada" : "Selecionar"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/planos")}
              className="btn-primary"
            >
              Escolher plano
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
