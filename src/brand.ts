/**
 * ONE place for everything brand-specific.
 * To adapt this for a real promoter, edit this file only
 * (plus swap /public/logo.svg if you add one).
 */
export const brand = {
  // PLACEHOLDER brand: not a real business
  name: "Nightfall Events",
  shortName: "Nightfall",
  tagline: "First access to tickets, guestlist and secret locations.",
  city: "London",

  // Shown in the header instead of an image logo. Replace with an <img> later.
  logoText: "NF",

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

  // The exact wording shown next to the (unticked) consent box.
  // It is stored with each sign-up as proof of what the person agreed to.
  consentText:
    "I agree to receive marketing about events and guestlists from Nightfall Events by email. I can unsubscribe at any time.",
} as const;
