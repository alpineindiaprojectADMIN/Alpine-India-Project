import { analytics } from "../content/analytics.mjs";

export function pageMetrics(slug, config = analytics) {
  const { cloudflareSiteToken, googleVerification } = config;
  if (cloudflareSiteToken !== null &&
      (typeof cloudflareSiteToken !== "string" || !/^[0-9a-f]{32}$/i.test(cloudflareSiteToken)))
    throw new Error("Expected the public Cloudflare Web Analytics site token");
  if (googleVerification !== null &&
      (typeof googleVerification !== "string" || !/^[a-zA-Z0-9_-]{20,100}$/.test(googleVerification)))
    throw new Error("Expected the public Google Search Console verification value");

  // Keep draft and pledge interactions free of third-party analytics.
  const measure = slug !== "ideas" && slug !== "respect-the-mountains" && cloudflareSiteToken;
  const connections = [];
  if (slug === "conditions") connections.push("https://api.open-meteo.com");
  if (measure) connections.push("https://cloudflareinsights.com/cdn-cgi/rum");
  const connect = connections.length ? " connect-src 'self' " + connections.join(" ") + ";" : "";
  const beacon = "https://static.cloudflareinsights.com/beacon.min.js";
  return {
    policy: connect + " script-src 'self'" + (measure ? " " + beacon : "") + ";",
    verification: slug === "index" && googleVerification
      ? `\n  <meta name="google-site-verification" content="${googleVerification}" />` : "",
    script: measure
      ? `\n<script type="module" src="${beacon}" data-cf-beacon='{"token":"${cloudflareSiteToken}"}'></script>` : "",
  };
}
