import { SectionHeader } from "../components/SectionHeader";

export function ContactPage() {
  return (
    <section className="section-shell py-8">
      <SectionHeader
        eyebrow="Contato"
        title="Quer organizar um acervo, fechar pedidos com mais estilo ou personalizar a experiencia da sua galeria?"
        description="A NexaWeb atende desde clientes que querem comprar uma unica foto ate operacoes que precisam de um fluxo mais premium para liberar, vender e entregar imagens."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <article className="glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.25em] text-gold">Email</p>
          <p className="mt-3 text-lg text-white">contato@nexaweb.studio</p>
          <p className="mt-2 text-sm text-mist">
            Ideal para enviar briefing, duvidas comerciais e pedidos de personalizacao da plataforma.
          </p>
        </article>
        <article className="glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.25em] text-gold">WhatsApp</p>
          <p className="mt-3 text-lg text-white">+55 11 99999-9999</p>
          <p className="mt-2 text-sm text-mist">
            Canal rapido para alinhamento de pedidos, suporte e confirmacoes durante o processo.
          </p>
        </article>
        <article className="glass-panel rounded-[2rem] p-8">
          <p className="text-xs uppercase tracking-[0.25em] text-gold">Operacao</p>
          <p className="mt-3 text-lg text-white">Seg a Sab, 09h as 20h</p>
          <p className="mt-2 text-sm text-mist">
            Janela de atendimento para onboarding, liberacoes e acompanhamento de entregas.
          </p>
        </article>
      </div>
    </section>
  );
}
