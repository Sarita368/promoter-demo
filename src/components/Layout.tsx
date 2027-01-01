import { Link, Outlet } from "react-router-dom";
import { brand } from "../brand";

export default function Layout() {
  return (
    <div className="app">
      {brand.demo.enabled && (
        <div className="demo-banner" role="note">
          <strong>{brand.demo.label}</strong> · {brand.demo.banner}
        </div>
      )}

      <header className="site-header">
        <Link to="/" className="brand-link" aria-label={`${brand.name} home`}>
          <span className="logo">{brand.logoText}</span>
          <span className="brand-name">{brand.name}</span>
          {brand.demo.enabled && <span className="demo-pill">{brand.demo.label}</span>}
        </Link>
        <nav className="site-nav" aria-label="Main">
          <Link to="/events">Events</Link>
          <Link to="/cities">Cities</Link>
          <Link to="/signup" className="btn btn-small">
            Join the VIP list
          </Link>
        </nav>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <span>
          © {new Date().getFullYear()} {brand.name}
          {brand.demo.enabled ? ` (${brand.demo.label})` : ""}
        </span>
        <span className="footer-links">
          <Link to="/privacy">Privacy notice</Link>
          <Link to="/admin">Admin</Link>
        </span>
        {brand.credit.enabled && (
          <span className="footer-credit">
            {brand.credit.text}{" "}
            <a href={brand.credit.url} target="_blank" rel="noopener noreferrer">
              <span className="credit-lilac">{brand.credit.nameFirst}</span>
              {brand.credit.nameRest}
            </a>
          </span>
        )}
      </footer>
    </div>
  );
}
