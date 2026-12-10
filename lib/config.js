export const SITE_NAME = "Unitrify";

// The one contact email, shown on /contact and in the Organization JSON-LD.
export const CONTACT_EMAIL = "info@unitrify.com";

// Reviews the converter and chart pages; the bio is on /about.
export const FOUNDER = "Kamran Ashraf";

// The site's own public profiles (Organization "sameAs"). Only add a URL after opening it.
export const SOCIAL_PROFILES = [
  "https://www.linkedin.com/company/unitrify",
  "https://github.com/Kamran-dev10/unitrify",
  "https://www.pinterest.com/unitrify/",
];

// Set NEXT_PUBLIC_SITE_URL to the real domain when deploying,
// e.g. NEXT_PUBLIC_SITE_URL=https://www.example.com (no trailing slash).
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
