/**
 * ONE place for everything brand-specific.
 * To adapt this for a real promoter, edit this file only
 * (plus swap /public/logo.svg if you add one).
 */
export const brand = {
  // PLACEHOLDER brand: not a real business
  name: "Nightfall Events",
  shortName: "Nightfall",
  tagline: "London's after-dark events: first access to tickets, guestlist and secret locations.",
  city: "London",

  // Shown in the header instead of an image logo. Replace with an <img> later.
  logoText: "NF",

  // "Website and database by ..." line in the footer. Set enabled to false to hide it.
  credit: {
    enabled: true,
    text: "Website and database by",
    nameFirst: "Bes", // shown in Bescode lilac
    nameRest: "code",
    url: "https://bescode.co.uk",
  },

  colors: {
    background: "#0e0b14",
    surface: "#1a1524",
    surfaceAlt: "#241c33",
    text: "#f4f1fa",
    textMuted: "#a79fb8",
    primary: "#ff4d8d",
    primaryText: "#ffffff",
    accent: "#7c5cff",
    border: "#352b49",
    danger: "#ff6b6b",
    success: "#4ade80",
  },

  // Button wording (from Paul's brief)
  copy: {
    heroButton: "Sign Up For Early Access",
    eventButton: "Get Notified",
    formButton: "Join The List",
  },

  // Demo labelling (turn off with demo.enabled = false for a real build)
  demo: {
    enabled: true,
    label: "Demo",
    banner:
      "DEMO ONLY: not a real promoter. Please use made-up details, not your own.",
  },

  // Privacy notice details: replace before using with real data
  privacy: {
    controllerName: "Nightfall Events (placeholder)",
    contactEmail: "privacy@example.com",
    retention: "Demo submissions are deleted regularly.",
  },

  // Consent wording shown next to each (unticked) box. The wording of every box a
  // person ticks is stored with their sign-up as proof of what they agreed to.
  consent: {
    email: "I agree to receive event updates and offers from Nightfall Events by email.",
    sms: "I agree to receive event updates and offers from Nightfall Events by SMS.",
    whatsapp: "I agree to receive event updates and offers from Nightfall Events by WhatsApp.",
    footer: "You can unsubscribe at any time.",
  },
} as const;
