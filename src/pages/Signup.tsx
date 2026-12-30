import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { brand } from "../brand";
import { GENRES } from "../lib/genres";
import { isConfigured, supabase } from "../lib/supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Map database error codes to friendly messages
function friendlyError(message: string): string {
  if (message.includes("invalid_email")) return "That email address doesn't look right.";
  if (message.includes("invalid_name")) return "Please enter a name (up to 100 characters).";
  if (message.includes("consent_required")) return "Please tick the box to agree to marketing messages.";
  if (message.includes("genre_required")) return "Pick at least one music style.";
  if (message.includes("invalid_genres")) return "Please choose from the music styles listed.";
  return "Something went wrong. Please try again.";
}

export default function Signup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const rawEvent = params.get("event");
  const eventId = rawEvent && UUID.test(rawEvent) ? rawEvent : null;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [consent, setConsent] = useState(false); // unticked by default, on purpose
  const [website, setWebsite] = useState(""); // honeypot
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  function toggleGenre(g: string) {
    setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError("The database isn't connected yet (see README step 3).");
      return;
    }
    if (!name.trim()) return setError("Please enter your name.");
    if (!email.trim()) return setError("Please enter your email.");
    if (genres.length === 0) return setError("Pick at least one music style.");
    if (!consent) return setError("Please tick the box to agree to marketing messages.");

    setBusy(true);
    const { error: rpcError } = await supabase.rpc("submit_signup", {
      p_name: name,
      p_email: email,
      p_genres: genres,
      p_consent: consent,
      p_consent_text: brand.consentText,
      p_event_id: eventId,
      p_website: website,
    });
    setBusy(false);

    if (rpcError) {
      setError(friendlyError(rpcError.message));
      return;
    }
    navigate("/confirmed");
  }

  return (
    <section className="narrow">
      <h1>Join the VIP list</h1>
      <p className="lead">Get first access to tickets, guestlist and secret locations.</p>

      {brand.demo.enabled && (
        <p className="notice">
          <strong>{brand.demo.label}:</strong> please use made-up details (e.g. "Test Person",
          test@example.com).
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="card form">
        <label className="field">
          <span>Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoComplete="name"
            required
          />
        </label>

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={254}
            autoComplete="email"
            required
          />
        </label>

        <fieldset className="field">
          <legend>Favourite music styles</legend>
          <div className="chips">
            {GENRES.map((g) => (
              <label key={g} className={`chip ${genres.includes(g) ? "chip-on" : ""}`}>
                <input
                  type="checkbox"
                  checked={genres.includes(g)}
                  onChange={() => toggleGenre(g)}
                />
                {g}
              </label>
            ))}
          </div>
        </fieldset>

        {/* Honeypot: hidden from people, tempting to bots */}
        <div className="hp" aria-hidden="true">
          <label>
            Website
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </label>
        </div>

        <label className="consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>
            {brand.consentText} See our <Link to="/privacy">privacy notice</Link>.
          </span>
        </label>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Joining…" : "Join the list"}
        </button>
      </form>
    </section>
  );
}
