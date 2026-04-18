import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SectionHeader } from "../components/SectionHeader";
import { formatPrice } from "../lib/format";
import { findPlan } from "../lib/plans";
import { supabase } from "../lib/supabase";
import { useCart } from "../providers/CartProvider";
import { useAuth } from "../providers/AuthProvider";

export function CartPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cartItems, itemCount, totalCents, removeItem, clearCart } = useCart();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function isMissingOrderFunction(messageText?: string) {
    return (
      messageText?.includes("create_order_with_photos") ||
      messageText?.includes("schema cache")
    );
  }

  async function handleCheckout() {
    if (!user || cartItems.length === 0) {
      return;
    }

    setBusy(true);
    setMessage(null);

    for (const item of cartItems) {
      const { error } = await supabase.rpc("create_order_with_photos", {
        selected_plan_type: item.planType,
        selected_photo_ids: item.photos.map((photo) => photo.id),
      });

      if (error) {
        if (
          isMissingOrderFunction(error.message) &&
          item.photos.length === 1 &&
          !item.planType.startsWith("pack_10")
        ) {
          const { error: legacyError } = await supabase.from("purchases").insert({
            user_id: user.id,
            photo_id: item.photos[0].id,
            plan_type: item.planType,
            amount_cents: item.totalCents,
          });

          if (!legacyError) {
            continue;
          }

          setMessage(`Nao foi possivel concluir o pedido: ${legacyError.message}`);
          setBusy(false);
          return;
        }

        if (isMissingOrderFunction(error.message)) {
          setMessage(
            "O Supabase ainda nao recebeu a migracao do carrinho novo. Rode o SQL atualizado para liberar pedidos com packs.",
          );
          setBusy(false);
          return;
        }

        setMessage(`Nao foi possivel concluir o pedido: ${error.message}`);
        setBusy(false);
        return;
      }
    }

    clearCart();
    setBusy(false);
    navigate("/minha-area");
  }

  return (
    <section className="section-shell py-8">
      <SectionHeader
        eyebrow="Carrinho"
        title="Revise tudo antes de fechar o pedido e transformar sua selecao em compra"
        description="Aqui a NexaWeb organiza as escolhas vindas da galeria para voce ajustar o pedido, remover itens ou seguir para a confirmacao final com mais seguranca."
      />

      {cartItems.length === 0 ? (
        <div className="glass-panel rounded-[2rem] p-10 text-center">
          <p className="text-lg text-white">Seu carrinho ainda esta vazio.</p>
          <p className="mt-3 text-sm leading-7 text-mist">
            Escolha um plano, marque suas fotos na galeria e volte aqui para
            revisar tudo antes de concluir o fluxo de compra.
          </p>
          <button
            type="button"
            onClick={() => navigate("/planos")}
            className="btn-primary mt-6"
          >
            Ver planos
          </button>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-6">
            {cartItems.map((item) => {
              const plan = findPlan(item.planType);

              return (
                <article
                  key={item.id}
                  className="glass-panel rounded-[2rem] p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.25em] text-gold">
                        {plan.name}
                      </p>
                      <h3 className="mt-2 text-2xl font-semibold text-white">
                        {formatPrice(item.totalCents)}
                      </h3>
                      <p className="mt-2 text-sm text-mist">
                        {plan.priceLabel} - {item.photos.length} foto(s)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-mist transition hover:text-white"
                    >
                      Remover
                    </button>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {item.photos.map((photo) => (
                      <div
                        key={`${item.id}-${photo.id}`}
                        className="rounded-[1.5rem] border border-white/10 bg-white/5 p-3"
                      >
                        <img
                          src={photo.previewUrl ?? ""}
                          alt={photo.title}
                          className="h-44 w-full rounded-[1.1rem] object-cover"
                        />
                        <p className="mt-3 text-sm font-medium text-white">
                          {photo.title}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="glass-panel h-fit rounded-[2rem] p-6">
            <p className="text-xs uppercase tracking-[0.25em] text-gold">
              Resumo
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-white">
              {formatPrice(totalCents)}
            </h2>
            <p className="mt-2 text-sm text-mist">
              {itemCount} foto(s) em {cartItems.length} selecao(oes)
            </p>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => navigate("/galeria")}
                className="btn-secondary w-full"
              >
                Continuar na galeria
              </button>
              <button
                type="button"
                onClick={() => void handleCheckout()}
                disabled={busy}
                className="btn-primary w-full"
              >
                {busy ? "Finalizando..." : "Finalizar compra"}
              </button>
            </div>

            {message ? (
              <p className="mt-4 text-sm text-gold">{message}</p>
            ) : null}
          </aside>
        </div>
      )}
    </section>
  );
}
