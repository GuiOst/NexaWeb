import { SectionHeader } from "../components/SectionHeader";

export function AboutPage() {
  return (
    <section className="section-shell py-8">
      <SectionHeader
        eyebrow="Sobre"
        title="NexaWeb e a camada digital que transforma galerias em uma experiencia mais forte, clara e vendavel"
        description="A proposta da NexaWeb e unir apresentacao visual, selecao inteligente e controle de acesso em uma plataforma que faz a foto parecer mais valiosa desde o primeiro clique."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <article className="glass-panel rounded-[2rem] p-8">
          <h3 className="text-2xl font-semibold text-white">Interface que aumenta percepcao de valor</h3>
          <p className="mt-4 text-sm leading-7 text-mist">
            Cada tela foi pensada para deixar a navegacao mais elegante, mais
            limpa e mais confiante, com foco em destacar a imagem, facilitar a
            escolha e reduzir atrito na hora da compra.
          </p>
        </article>
        <article className="glass-panel rounded-[2rem] p-8">
          <h3 className="text-2xl font-semibold text-white">Base segura por tras da vitrine</h3>
          <p className="mt-4 text-sm leading-7 text-mist">
            Por tras do visual da NexaWeb existe autenticacao com Supabase,
            regras de acesso, banco protegido e storage privado para garantir que
            cada foto apareca apenas para quem realmente deve ve-la.
          </p>
        </article>
      </div>
    </section>
  );
}
