import { Link } from "react-router-dom";
import { Hero } from "../components/Hero";
import { SectionHeader } from "../components/SectionHeader";

const benefits = [
  {
    title: "Acabamento que valoriza",
    copy: "Cada foto passa por um tratamento que respeita seu estilo e entrega uma imagem pronta para publicar, guardar ou presentear.",
  },
  {
    title: "Entrega organizada",
    copy: "Voce escolhe entre foto unica, impressao ou packs completos e recebe tudo com uma jornada clara e sem ruido.",
  },
  {
    title: "Privacidade sob controle",
    copy: "Fotos publicas, restritas ou exclusivas para usuarios logados ficam protegidas com acesso liberado somente para quem deve ver.",
  },
];

export function HomePage() {
  return (
    <div className="space-y-20 pb-8">
      <Hero />

      <section className="section-shell">
        <SectionHeader
          eyebrow="Manifesto"
          title="NexaWeb foi pensado para transformar galerias em experiencias digitais de alto impacto"
          description="Tudo aqui foi desenhado para parecer mais contemporaneo, mais dinamico e mais premium, com uma identidade que lembra produto digital bem construido."
        />
        <div className="grid gap-6 md:grid-cols-3">
          {benefits.map((item) => (
            <article
              key={item.title}
              className="glass-panel card-hover rounded-[2rem] p-6"
            >
              <h3 className="text-xl font-semibold text-white">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-mist">{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-shell">
        <div className="overflow-hidden rounded-[2.5rem] border border-gold/20 bg-[linear-gradient(135deg,#0c1b2c_0%,#12385e_55%,#29c7d8_100%)] p-8 sm:p-12">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">NexaWeb Flow</p>
          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="section-title">
                Escolha, selecione e finalize tudo em um fluxo visual mais direto, moderno e intuitivo.
              </h2>
              <p className="mt-4 section-copy">
                NexaWeb organiza desde a descoberta da foto ate o download final,
                com planos claros, selecao inteligente e uma navegacao com cara de plataforma premium.
              </p>
            </div>
            <Link to="/planos" className="btn-primary">
              Explorar planos
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
