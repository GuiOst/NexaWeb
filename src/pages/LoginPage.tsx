import { FormEvent, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { authSchema, loginSchema } from "../lib/validators";

type Mode = "login" | "register";

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const redirectTo = useMemo(
    () =>
      ((location.state as { redirectTo?: string } | null)?.redirectTo ??
        "/minha-area"),
    [location.state],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    if (mode === "register") {
      const parsed = authSchema.safeParse({ fullName, email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Dados invalidos.");
        setLoading(false);
        return;
      }

      const { error: registerError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (registerError) {
        setError(registerError.message);
        setLoading(false);
        return;
      }

      setSuccess(
        "Cadastro realizado. Verifique seu e-mail para confirmar a conta e liberar toda a experiencia.",
      );
      setLoading(false);
      return;
    }

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados invalidos.");
      setLoading(false);
      return;
    }

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError) {
      setError(loginError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    navigate(redirectTo, { replace: true });
  }

  return (
    <section className="section-shell py-8">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] border border-white/10 bg-[#0a1628] shadow-glow lg:grid lg:grid-cols-[0.95fr_1.05fr]">
        <div className="hidden bg-[linear-gradient(180deg,rgba(41,199,216,0.2),rgba(7,17,29,0.3)),url('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80')] bg-cover bg-center p-10 lg:block">
          <div className="flex h-full flex-col justify-end rounded-[2rem] border border-white/10 bg-base/40 p-8 backdrop-blur-sm">
            <p className="text-xs uppercase tracking-[0.3em] text-gold">
              NexaWeb Access
            </p>
            <h1 className="title-font mt-4 text-4xl text-sand">
              Entre para liberar sua galeria privada, seu carrinho e seus downloads com um unico acesso.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-mist">
              Seu login conecta filtros personalizados, fotos exclusivas,
              historico de pedidos e toda a camada protegida da plataforma.
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`rounded-full px-5 py-2 text-sm ${
                mode === "login" ? "bg-coral text-white" : "bg-white/5 text-mist"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`rounded-full px-5 py-2 text-sm ${
                mode === "register"
                  ? "bg-coral text-white"
                  : "bg-white/5 text-mist"
              }`}
            >
              Registro
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {mode === "register" ? (
              <label className="block">
                <span className="mb-2 block text-sm text-mist">Nome completo</span>
                <input
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-gold/50"
                  placeholder="Como voce quer aparecer no seu perfil"
                />
              </label>
            ) : null}

            <label className="block">
              <span className="mb-2 block text-sm text-mist">E-mail</span>
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-gold/50"
                placeholder="seunome@email.com"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm text-mist">Senha</span>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-gold/50"
                placeholder={
                  mode === "login"
                    ? "Digite sua senha"
                    : "Crie uma senha forte para proteger sua conta"
                }
              />
            </label>

            {error ? <p className="text-sm text-red-200">{error}</p> : null}
            {success ? <p className="text-sm text-gold">{success}</p> : null}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-75"
            >
              {loading
                ? "Processando..."
                : mode === "login"
                  ? "Entrar"
                  : "Criar conta"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
