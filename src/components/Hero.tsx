import { Link } from "react-router-dom";

export function Hero() {
  return (
    <section className="section-shell grid gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-16">
      <div className="animate-fadeUp space-y-6">
        <span className="inline-flex rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-gold">
          NexaWeb
        </span>
        <h1 className="title-font max-w-3xl text-5xl leading-tight text-sand sm:text-6xl">
          Um palco digital para fotos marcantes, selecao inteligente e entrega impecavel.
        </h1>
        <p className="max-w-2xl text-base leading-8 text-mist sm:text-lg">
          NexaWeb transforma o jeito de apresentar e vender fotos: uma interface
          forte, organizada e futurista para escolher imagens, montar pedidos e
          liberar downloads com uma experiencia premium.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link to="/galeria" className="btn-primary">
            Entrar na galeria
          </Link>
          <Link to="/planos" className="btn-secondary">
            Descobrir os formatos
          </Link>
        </div>
      </div>

      <div className="animate-float">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-plum p-3 shadow-glow">
          <img
            src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80"
            alt="Preview artistico de ensaio fotografico"
            className="h-[560px] w-full rounded-[1.5rem] object-cover"
          />
          <div className="absolute inset-x-6 bottom-6 rounded-[1.5rem] border border-white/10 bg-base/75 p-5 backdrop-blur">
            <p className="text-sm uppercase tracking-[0.25em] text-gold">
              Interface signature
            </p>
            <p className="mt-2 text-lg text-white">
              Energia visual, contraste limpo e uma atmosfera digital pensada para destacar cada imagem.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
