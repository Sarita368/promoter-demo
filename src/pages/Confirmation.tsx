import { Link } from "react-router-dom";
import { brand } from "../brand";

export default function Confirmation() {
  return (
    <section className="narrow center">
      <div className="tick" aria-hidden="true">✓</div>
      <h1>You're on the list</h1>
      <p className="lead">
        Thanks for joining {brand.name}. We'll be in touch about events that match your music
        taste.
      </p>
      {brand.demo.enabled && (
        <p className="notice">
          <strong>{brand.demo.label}:</strong> no real emails are sent from this demo.
        </p>
      )}
      <p className="muted">
        You can ask us to change or delete your details at any time. See the{" "}
        <Link to="/privacy">privacy notice</Link>.
      </p>
      <Link to="/" className="btn btn-outline">
        Back to events
      </Link>
    </section>
  );
}
