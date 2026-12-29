import { places } from "../content/guide.mjs";
import { forecastPoints } from "../content/forecast.mjs";
import { escape, link, section } from "./layout.mjs";

const choices = Object.entries(forecastPoints).map(([id, [lat, lon]]) => {
  const place = places.find((p) => p.id === id);
  return `<option value="${id}" data-lat="${lat}" data-lon="${lon}">${escape(place.name)}</option>`;
});

export const forecast = section(
  "Snow report and forecast",
  `<p>Check the estimated snow depth, recent snowfall and what’s forecast for your next day on the mountain. Conditions on upper slopes can differ from the area shown.</p>
  <p><strong>Model estimates only.</strong> Check ${link("#weather", "IMD observations and warnings")} and ${link("#bulletins", "avalanche bulletins")} separately. A forecast cannot confirm slope safety or lift access.</p>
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
          <p class="eyebrow">Estimated snow depth</p>
          <h3 id="forecast-name">Area forecast</h3>
          <strong id="forecast-depth"></strong>
          <span id="forecast-depth-time"></span>
        </div>
        <div class="snow-totals">
          <h4>New snowfall</h4>
          <div>Fresh snow · past 24 h<strong id="forecast-past-day"></strong></div>
          <div>Last 7 days<strong id="forecast-past-week"></strong></div>
          <div>Next 24 hours<strong id="forecast-next-day"></strong></div>
        </div>
      </div>
      <div class="snow-latest">
        <div><h4>Last snowfall</h4><span id="forecast-last"></span></div>
        <a id="forecast-facilities" href="#facilities">Lifts and facilities</a>
      </div>
      <p class="meta" id="forecast-window"></p>
      <p class="meta">Depth includes older layers. Fresh snow estimates how much fell in the past 24 hours. The loose layer on a run may differ. Last snowfall groups consecutive snowy hours in the past week. A dash (—) means data is missing.</p>
      <div class="ride-weather">
        <h4 id="forecast-hour">Hourly forecast</h4>
        <div class="forecast-stats">
          <div>Air temp<strong id="forecast-temp"></strong></div>
          <div>Feels like<strong id="forecast-feels"></strong></div>
          <div>Wind<strong id="forecast-wind"></strong></div>
          <div>Peak gust<strong id="forecast-gust"></strong></div>
          <div>Visibility<strong id="forecast-visibility"></strong></div>
          <div>New snow · 1 h<strong id="forecast-snow"></strong></div>
        </div>
      </div>
      <p class="meta" id="forecast-stamp"></p>
      <p class="meta">Weather data by ${link("https://open-meteo.com/", "Open-Meteo")} (${link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")}). AIP sums hourly snowfall, converts depth to cm and visibility to km, and rounds the results.</p>
      <button class="reset" id="forecast-expand" type="button" aria-expanded="false" aria-controls="forecast-more">Show all 24 hours</button>
      <table class="forecast-table">
        <caption id="forecast-caption">Next six hours · IST</caption>
        <thead><tr><th scope="col">Time</th><th scope="col">Temp<br />°C</th><th scope="col">Wind<br />km/h</th><th scope="col">Gust<br />km/h</th><th scope="col">New snow<br />cm</th></tr></thead>
        <tbody id="forecast-hours"></tbody>
        <tbody id="forecast-more" hidden></tbody>
      </table>
      <p class="meta">Snowfall and peak gusts cover the hour ending at the time shown.</p>
      <details open>\n        <summary>Seven-day forecast</summary>
        <table class="forecast-table">
          <caption>Full calendar days · IST</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">Low<br />°C</th><th scope="col">High<br />°C</th><th scope="col">Gust<br />km/h</th><th scope="col">New snow<br />cm</th></tr></thead>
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
