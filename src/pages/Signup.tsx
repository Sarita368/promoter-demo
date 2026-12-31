import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { brand } from "../brand";
import { useCities } from "../lib/data";
import { GENRES } from "../lib/genres";
import { normalizePhone } from "../lib/phone";
import { isConfigured, supabase } from "../lib/supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Map database error codes to friendly messages
function friendlyError(message: string): string {
  if (message.includes("invalid_email")) return "That email address doesn't look right.";
  if (message.includes("invalid_name")) return "Please enter your first name (up to 100 characters).";
  if (message.includes("consent_required")) return "Please tick at least one box so we know how to contact you.";
  if (message.includes("genre_required")) return "Pick at least one music style.";
  if (message.includes("invalid_genres")) return "Please choose from the music styles listed.";
  if (message.includes("invalid_phone")) return "That phone number doesn't look right.";
  if (message.includes("phone_required")) return "Add your phone number for SMS or WhatsApp updates.";
  if (message.includes("phone_needs_consent"))
    return "Tick SMS or WhatsApp if you'd like updates on your phone, or clear the number.";
  if (message.includes("invalid_city")) return "Please choose a city from the list.";
  return "Something went wrong. Please try again.";
}

export default function Signup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const rawEvent = params.get("event");
  const eventId = rawEvent && UUID.test(rawEvent) ? rawEvent : null;

  const { cities } = useCities();
  const cityOptions = [...cities.map((c) => c.name), "Other"];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState<string>("London");
  const [genres, setGenres] = useState<string[]>([]);
  // All consent boxes start unticked, on purpose
  const [emailConsent, setEmailConsent] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const [whatsappConsent, setWhatsappConsent] = useState(false);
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
      setError("The database isn't connected yet (see README step 4).");
      return;
    }
    if (!name.trim()) return setError("Please enter your first name.");
    if (!email.trim()) return setError("Please enter your email.");
    if (genres.length === 0) return setError("Pick at least one music style.");

    const cleanPhone = normalizePhone(phone);
    if (cleanPhone === "invalid") return setError("That phone number doesn't look right.");
    const wantsPhone = smsConsent || whatsappConsent;
    if (wantsPhone && !cleanPhone) return setError("Add your phone number for SMS or WhatsApp updates.");
    if (cleanPhone && !wantsPhone)
      return setError("Tick SMS or WhatsApp if you'd like updates on your phone, or clear the number.");
    if (!emailConsent && !smsConsent && !whatsappConsent)
      return setError("Please tick at least one box so we know how to contact you.");

    // The exact wording of every box they ticked, kept as proof of consent
    const consentText = [
      emailConsent && brand.consent.email,
      smsConsent && brand.consent.sms,
      whatsappConsent && brand.consent.whatsapp,
    ]
      .filter(Boolean)
      .join(" ");

    setBusy(true);
    const { error: rpcError } = await supabase.rpc("submit_signup", {
      p_name: name,
      p_email: email,
      p_genres: genres,
      p_city: city,
      p_phone: phone,
      p_email_consent: emailConsent,
      p_sms_consent: smsConsent,
      p_whatsapp_consent: whatsappConsent,
      p_consent_text: consentText,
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
          <strong>{brand.demo.label}:</strong> please use made-up details (e.g. "Test", test@example.com,
          07700 900123).
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="card form">
        <label className="field">
          <span>First name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoComplete="given-name"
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

        <label className="field">
          <span>Telephone number (only needed for SMS or WhatsApp)</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={30}
            autoComplete="tel"
            inputMode="tel"
          />
        </label>

        <fieldset className="field">
          <legend>City</legend>
          <div className="chips">
            {cityOptions.map((c) => (
              <label key={c} className={`chip ${city === c ? "chip-on" : ""}`}>
                <input
                  type="radio"
                  name="city"
                  checked={city === c}
                  onChange={() => setCity(c)}
                />
                {c}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend>Music you're into</legend>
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

        <fieldset className="field">
          <legend>How can we contact you? (tick any you're happy with)</legend>
          <label className="consent">
            <input
              type="checkbox"
              checked={emailConsent}
              onChange={(e) => setEmailConsent(e.target.checked)}
            />
            <span>{brand.consent.email}</span>
          </label>
          <label className="consent">
            <input
              type="checkbox"
              checked={smsConsent}
              onChange={(e) => setSmsConsent(e.target.checked)}
            />
            <span>{brand.consent.sms}</span>
          </label>
          <label className="consent">
            <input
              type="checkbox"
              checked={whatsappConsent}
              onChange={(e) => setWhatsappConsent(e.target.checked)}
            />
            <span>{brand.consent.whatsapp}</span>
          </label>
          <p className="muted small">
            {brand.consent.footer} See our <Link to="/privacy">privacy notice</Link>.
          </p>
        </fieldset>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Joining…" : brand.copy.formButton}
        </button>
      </form>
    </section>
  );
}
