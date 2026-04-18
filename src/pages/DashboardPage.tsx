import { useMemo, useState } from "react";
import { AdminPhotoManager } from "../components/AdminPhotoManager";
import { SectionHeader } from "../components/SectionHeader";
import { formatDate, formatPrice } from "../lib/format";
import { findPlan } from "../lib/plans";
import { usePurchases } from "../hooks/usePurchases";
import { useAuth } from "../providers/AuthProvider";

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { purchases, loading, error } = usePurchases(user?.id);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const userName = useMemo(
    () =>
      profile?.full_name ||
      user?.user_metadata.full_name?.toString() ||
      user?.email ||
      "Cliente",
    [profile?.full_name, user],
  );

  async function handleDownload(
    signedUrl: string,
    fileName: string,
    purchaseId: string,
  ) {
    try {
      setDownloadingId(purchaseId);
      const response = await fetch(signedUrl);

      if (!response.ok) {
        throw new Error("Falha ao baixar o arquivo.");
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${fileName || "foto"}.jpg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.alert(
        "Nao foi possivel iniciar o download. Atualize a pagina e tente novamente.",
      );
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <section className="section-shell py-8">
      <SectionHeader
        eyebrow="Area protegida"
        title={`Bem-vindo, ${userName}`}
        description="Esta e a sua central NexaWeb: um painel protegido para acompanhar fotos liberadas, revisar compras e acessar conteudos reservados com mais clareza."
      />

      {loading ? (
        <div className="glass-panel rounded-[2rem] p-10 text-center text-mist">
          Sincronizando sua area protegida...
        </div>
      ) : null}

      {error ? (
        <div className="glass-panel rounded-[2rem] p-10 text-center text-red-200">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="glass-panel rounded-[2rem] p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold text-white">
              Minhas Fotos disponiveis
            </h2>
            <span className="rounded-full bg-gold/10 px-4 py-2 text-xs uppercase tracking-[0.2em] text-gold">
              {purchases.length} liberadas
            </span>
          </div>

            {purchases.length === 0 && !loading ? (
              <p className="mt-6 text-sm leading-7 text-mist">
              Ainda nao existe nenhuma foto liberada para sua conta. Explore a
              galeria, selecione um plano e acompanhe tudo por aqui quando o
              pedido for concluido.
              </p>
            ) : null}

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {purchases.map((purchase) => (
              <article
                key={purchase.id}
                className="rounded-[1.75rem] border border-white/10 bg-white/5 p-4"
              >
                {purchase.signedUrl ? (
                  <img
                    src={purchase.signedUrl}
                    alt={purchase.photo?.title}
                    className="h-52 w-full rounded-[1.3rem] object-cover"
                  />
                ) : (
                  <div className="flex h-52 items-center justify-center rounded-[1.3rem] bg-white/5 text-sm text-mist">
                    URL protegida indisponivel
                  </div>
                )}
                <h3 className="mt-4 text-lg font-semibold text-white">
                  {purchase.photo?.title}
                </h3>
                <p className="mt-2 text-sm text-mist">
                  Plano {findPlan(purchase.plan_type).name}
                </p>
                {purchase.signedUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      void handleDownload(
                        purchase.signedUrl!,
                        purchase.photo?.title ?? "foto",
                        purchase.id,
                      )
                    }
                    disabled={downloadingId === purchase.id}
                    className="btn-secondary mt-4 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {downloadingId === purchase.id
                      ? "Baixando..."
                      : "Download da foto"}
                  </button>
                ) : null}
              </article>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6">
          <h2 className="text-2xl font-semibold text-white">Fotos compradas</h2>
          <div className="mt-6 space-y-4">
            {purchases.map((purchase) => (
              <div
                key={`${purchase.id}-history`}
                className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4"
              >
                <p className="text-sm font-medium text-white">
                  {purchase.photo?.title}
                </p>
                <p className="mt-2 text-sm text-mist">
                  {findPlan(purchase.plan_type).name} -{" "}
                  {formatPrice(purchase.amount_cents)}
                </p>
                <p className="mt-1 text-xs uppercase tracking-[0.2em] text-gold">
                  {formatDate(purchase.created_at)}
                </p>
              </div>
            ))}
            {purchases.length === 0 && !loading ? (
              <p className="text-sm leading-7 text-mist">
                Seu historico aparecera aqui assim que a primeira compra for
                registrada e vinculada ao seu acesso.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {profile?.is_admin && user ? (
        <div className="mt-6">
          <AdminPhotoManager adminId={user.id} />
        </div>
      ) : null}
    </section>
  );
}
