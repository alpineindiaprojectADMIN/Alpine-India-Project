import { places } from "../content/guide.mjs";
import { forecastPoints } from "../content/forecast.mjs";
import { escape, link, section } from "./layout.mjs";

const choices = Object.entries(forecastPoints).map(([id, [lat, lon]]) => {
  const place = places.find((p) => p.id === id);
  return `<option value="${id}" data-lat="${lat}" data-lon="${lon}">${escape(place.name)}</option>`;
});

export const forecast = section(
  "Mountain forecast",
  `<p>Compare hourly weather and seven days of predicted snowfall. Each forecast covers a local area. Upper slopes can have very different conditions.</p>
  <p><strong>Model forecast only.</strong> Check ${link("#weather", "IMD observations and warnings")} and ${link("#bulletins", "avalanche bulletins")} separately. A forecast cannot confirm slope safety or lift access.</p>
  <div id="forecast-app" hidden>
    <div class="forecast-controls">
      <label>Destination<select id="forecast-place">${choices.join("")}</select></label>
      <button type="button" class="btn" id="forecast-load" aria-describedby="forecast-privacy">Show forecast</button>
    </div>
    <p class="meta" id="forecast-privacy">When you request a forecast, Open-Meteo receives your IP address and the selected area’s coordinates. AIP doesn’t use your GPS. ${link("https://open-meteo.com/en/terms", "Provider terms")}</p>
    <p id="forecast-status" role="status"></p>
    <div id="forecast-result" hidden>
      <div class="forecast-summary">
        <div>
          <p class="eyebrow" id="forecast-hour"></p>
          <h3 id="forecast-name">Area forecast</h3>
          <strong id="forecast-temp"></strong>
          <span id="forecast-feels"></span>
        </div>
        <div class="forecast-stats">
          <div>Wind<strong id="forecast-wind"></strong></div>
          <div>Peak gust · 1 h<strong id="forecast-gust"></strong></div>
          <div>Visibility<strong id="forecast-visibility"></strong></div>
          <div>Snowfall · 1 h<strong id="forecast-snow"></strong></div>
        </div>
      </div>
      <p class="meta" id="forecast-stamp"></p>
      <p class="meta">Weather data by ${link("https://open-meteo.com/", "Open-Meteo")} (${link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")}). Values rounded. Visibility converted to kilometres.</p>
      <table class="forecast-table">
        <caption>Next six hours · IST</caption>
        <thead><tr><th scope="col">Time</th><th scope="col">Temp<br />°C</th><th scope="col">Wind<br />km/h</th><th scope="col">Gust<br />km/h</th><th scope="col">Snow<br />cm</th></tr></thead>
        <tbody id="forecast-hours"></tbody>
      </table>
      <p class="meta">Snowfall and peak gusts cover the hour ending at the time shown. Unavailable values appear as “—”.</p>
      <details>
        <summary>Seven-day forecast</summary>
        <table class="forecast-table">
          <caption>Full calendar days · IST</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">Low<br />°C</th><th scope="col">High<br />°C</th><th scope="col">Gust<br />km/h</th><th scope="col">Snow<br />cm</th></tr></thead>
          <tbody id="forecast-days"></tbody>
        </table>
        <p class="meta">Today’s totals include earlier hours. Snow is predicted new snowfall for the entire day. The Gulmarg station report below is a separate source for measured depth.</p>
      </details>
    </div>
  </div>
  <noscript><p>Interactive forecasts need JavaScript. Use the official forecasts and warnings below.</p></noscript>
  <details><summary>Which places do these forecasts cover?</summary>
    <p>Gulmarg in Baramulla and Auli in Chamoli use ${link("https://www.geonames.org/", "GeoNames")} place records. Solang Valley uses Solang village near Manali from ${link("https://www.openstreetmap.org/copyright", "© OpenStreetMap contributors")}. Points are rounded. Forecast grids can extend several kilometres from each point.</p>
    <p>The elevation is Open-Meteo’s estimate for the forecast point. Times show when AIP retrieved the forecast and when to refresh it. Weather models update on different schedules.</p>
  </details>`,
  "forecast",
);
