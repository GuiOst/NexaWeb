import { Link, NavLink } from "react-router-dom";
import { useCart } from "../providers/CartProvider";
import { useAuth } from "../providers/AuthProvider";

const navItems = [
  { to: "/", label: "Inicio" },
  { to: "/galeria", label: "Galeria" },
  { to: "/planos", label: "Planos" },
  { to: "/sobre", label: "Sobre" },
  { to: "/contato", label: "Contato" },
];

export function Navbar() {
  const { user, profile, signOut } = useAuth();
  const { itemCount } = useCart();
  const profileName =
    profile?.full_name ||
    user?.user_metadata.full_name?.toString() ||
    user?.email?.split("@")[0];

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-base/70 backdrop-blur-xl">
      <div className="section-shell flex h-20 items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-3">
          <span className="brand-mark title-font inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/20 bg-gold/10 text-2xl font-bold text-sand">
            N
          </span>
          <div className="flex flex-col">
            <span className="title-font text-2xl font-bold leading-none text-sand">
              NexaWeb
            </span>
            <span className="text-[10px] uppercase tracking-[0.35em] text-mist">
              Visual Commerce
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `text-sm transition ${
                  isActive ? "text-gold" : "text-mist hover:text-white"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {!user ? (
          <Link to="/login" className="btn-primary">
            Login
          </Link>
        ) : (
          <div className="flex items-center gap-3">
            <Link
              to="/carrinho"
              className="relative inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:border-gold/40 hover:bg-white/10"
            >
              Carrinho
              {itemCount > 0 ? (
                <span className="ml-2 inline-flex min-w-6 items-center justify-center rounded-full bg-coral px-2 py-1 text-xs font-semibold text-[#07111d]">
                  {itemCount}
                </span>
              ) : null}
            </Link>

            <div className="group relative -my-3 py-3">
              <button className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white">
                {profileName}
              </button>
              <div className="invisible absolute right-0 top-full pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100">
                <div className="w-44 rounded-2xl border border-white/10 bg-base/95 p-2 shadow-glow">
                  <Link
                    to="/minha-area"
                    className="block rounded-xl px-3 py-2 text-sm text-mist transition hover:bg-white/5 hover:text-white"
                  >
                    Minha Area
                  </Link>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="block w-full rounded-xl px-3 py-2 text-left text-sm text-mist transition hover:bg-white/5 hover:text-white"
                  >
                    Sair
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="section-shell pb-4 md:hidden">
        <nav className="flex flex-wrap gap-2">
          {navItems.map((item) => (
            <NavLink
              key={`${item.to}-mobile`}
              to={item.to}
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-xs uppercase tracking-[0.2em] transition ${
                  isActive
                    ? "bg-gold/15 text-gold"
                    : "bg-white/5 text-mist hover:text-white"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {user ? (
            <NavLink
              to="/carrinho"
              className={({ isActive }) =>
                `rounded-full px-4 py-2 text-xs uppercase tracking-[0.2em] transition ${
                  isActive
                    ? "bg-gold/15 text-gold"
                    : "bg-white/5 text-mist hover:text-white"
                }`
              }
            >
              Carrinho {itemCount > 0 ? `(${itemCount})` : ""}
            </NavLink>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
