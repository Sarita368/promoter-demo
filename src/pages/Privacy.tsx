import { brand } from "../brand";

export default function Privacy() {
  const { privacy } = brand;
  return (
    <section className="narrow prose">
      <h1>Privacy notice</h1>

      {brand.demo.enabled && (
        <p className="notice">
          <strong>{brand.demo.label}:</strong> this is a demonstration with a placeholder brand.
          The text below is a template and has not been reviewed by a lawyer. Please don't enter
          real personal details.
        </p>
      )}

      <h2>Who we are</h2>
      <p>
        {privacy.controllerName} is responsible for your information. Contact:{" "}
        <a href={`mailto:${privacy.contactEmail}`}>{privacy.contactEmail}</a>.
      </p>

      <h2>What we collect</h2>
      <p>
        Your first name, email address, city (London or other), the music styles you pick and,
        if you give one, your phone number. We also record which of email, SMS and WhatsApp you
        agreed to, the date, and the exact wording you agreed to. If you join an event's list,
        we note which event, and if you're checked in at the door, that you arrived.
      </p>

<h2>Why we use it</h2>
      <p>
        To send you information about events and guestlists you asked to hear about, only through
        the channels you ticked, and to run the guestlist on the night. We rely on your consent
        for marketing messages, and we only keep a phone number if you agreed to be contacted on it.
      </p>

      <h2>Who sees it</h2>
      <p>
        Only authorised team members, signed in to a private system. We don't sell your details.
        Our database provider stores the data on our behalf.
      </p>

      <h2>How long we keep it</h2>
      <p>{privacy.retention}</p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your information, and you can withdraw your consent
        for any channel at any time, by emailing us. You can also complain to the Information
        Commissioner's Office (ico.org.uk).
      </p>
    </section>
  );
}
