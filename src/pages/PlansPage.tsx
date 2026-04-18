import { useNavigate } from "react-router-dom";
import { SectionHeader } from "../components/SectionHeader";
import { formatPrice } from "../lib/format";
import { plans } from "../lib/plans";
import { useAuth } from "../providers/AuthProvider";

export function PlansPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  function handleChoosePlan(planId: string) {
    const redirectTo = `/galeria?plan=${planId}`;

    if (!user) {
      navigate("/login", { state: { redirectTo } });
      return;
    }

    navigate(redirectTo);
  }

  return (
    <section className="section-shell py-8">
      <SectionHeader
        eyebrow="Planos"
        title="Planos NexaWeb para compra rapida, selecao em pack e entrega digital ou impressa"
        description="Escolha o formato ideal para uma foto unica ou monte um pacote completo com a mesma experiencia visual, de selecao e checkout dentro da plataforma."
      />

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className={`glass-panel card-hover rounded-[2rem] p-8 ${
              plan.highlight ? "border-gold/30 bg-white/10" : ""
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <p className="text-xs uppercase tracking-[0.3em] text-gold">
                {plan.name}
              </p>
              {plan.highlight ? (
                <span className="rounded-full bg-gold/15 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-gold">
                  {plan.highlight}
                </span>
              ) : null}
            </div>
            <h3 className="mt-5 text-4xl font-semibold text-white">
              {formatPrice(plan.priceCents)}
            </h3>
            <p className="mt-2 text-sm uppercase tracking-[0.25em] text-mist">
              {plan.priceLabel}
            </p>
            <p className="mt-4 text-sm leading-7 text-mist">{plan.description}</p>
            <div className="mt-6 space-y-3">
              {plan.features.map((feature) => (
                <p
                  key={feature}
                  className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-white"
                >
                  {feature}
                </p>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleChoosePlan(plan.id)}
              className="btn-primary mt-8"
            >
              Escolher este plano
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
