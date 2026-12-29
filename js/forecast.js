// Keep forecast data on this page only. No request runs until the visitor asks.
(() => {
  const element = (key) => document.getElementById("forecast-" + key);
  const place = element("place");
  const button = element("load");
  const status = element("status");
  const result = element("result");
  const hour = 3600000;
  const offset = 5.5 * hour;
  const hourly = {
    temperature_2m: "°C", apparent_temperature: "°C", wind_speed_10m: "km/h",
    wind_gusts_10m: "km/h", snowfall: "cm", visibility: "m",
  };
  const daily = {
    temperature_2m_max: "°C", temperature_2m_min: "°C",
    snowfall_sum: "cm", wind_gusts_10m_max: "km/h",
  };
  const monthDay = new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", timeZone: "Asia/Kolkata",
  });
  const iso = (ms) => new Date(ms + offset).toISOString().slice(0, 16);
  const stamp = (ms) => monthDay.format(ms) + " " + iso(ms).slice(11);
  const missing = "—";
  const value = (n, unit = "") => {
    if (n === null) return missing;
    // Avoid presenting a positive trace as no snow.
    if (n > 0 && n < 0.1) return "<0.1" + unit;
    return Number(n.toFixed(1)) + unit;
  };

  function validateSeries(data, key, fields, midnight, step, length) {
    const series = data[key];
    const units = data[key + "_units"];
    if (units.time !== "iso8601" || !Array.isArray(series.time) || series.time.length !== length ||
        series.time.some((time, i) => time !== iso(midnight + i * step).slice(0, key === "daily" ? 10 : 16)))
      throw new Error("Unexpected forecast window");
    for (const [name, unit] of Object.entries(fields)) {
      const values = series[name];
      if (units[name] !== unit || !Array.isArray(values) || values.length !== length ||
          values.some((n) => n !== null && (!Number.isFinite(n) ||
            (unit === "°C" ? Math.abs(n) > 100 : n < 0 || n > (unit === "m" ? 1000000 : 1000)))))
        throw new Error("Unexpected forecast field");
    }
  }

  function validate(data, point, now) {
    // Only accept a nearby model grid in the pilot's elevation range.
    if (data.utc_offset_seconds !== offset / 1000 ||
        !Number.isFinite(data.latitude) || !Number.isFinite(data.longitude) ||
        Math.hypot(data.latitude - point.lat, data.longitude - point.lon) > 0.15 ||
        !Number.isFinite(data.elevation) || data.elevation < 1500 || data.elevation > 4000)
      throw new Error("Unexpected forecast area");
    const midnight = Date.parse(iso(now).slice(0, 10) + "T00:00:00+05:30");
    validateSeries(data, "hourly", hourly, midnight, hour, 168);
    validateSeries(data, "daily", daily, midnight, 24 * hour, 7);
    const days = data.daily;
    if (days.temperature_2m_min.some((low, i) =>
      low !== null && days.temperature_2m_max[i] !== null && low > days.temperature_2m_max[i]))
      throw new Error("Inconsistent temperature range");
    const start = Math.floor((now - midnight) / hour) + 1;
    if (data.hourly.temperature_2m.slice(start, start + 6).every((n) => n === null))
      throw new Error("Missing hourly forecast");
    return { start, first: midnight + start * hour };
  }

  function row(label, numbers) {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = label;
    tr.append(th);
    for (const n of numbers) tr.insertCell().textContent = value(n);
    return tr;
  }

  function render(data, option, now, first, start, expires) {
    const h = data.hourly;
    const d = data.daily;
    const visibility = h.visibility[start];
    element("name").textContent = option.text + " · " + Math.round(data.elevation) + " m";
    element("hour").textContent = "Model · " + stamp(first) + " IST";
    element("temp").textContent = value(h.temperature_2m[start], "°C");
    element("feels").textContent = "Feels like " + value(h.apparent_temperature[start], "°C");
    element("wind").textContent = value(h.wind_speed_10m[start], " km/h");
    element("gust").textContent = value(h.wind_gusts_10m[start], " km/h");
    element("visibility").textContent = value(visibility === null ? null : visibility / 1000, " km");
    element("snow").textContent = value(h.snowfall[start], " cm");
    element("stamp").textContent = "Retrieved " + stamp(now) + " IST · Refresh by " + stamp(expires) + " IST";
    element("hours").replaceChildren(...Array.from({ length: 6 }, (_, k) => {
      const i = start + k;
      return row(stamp(first + k * hour), [h.temperature_2m[i], h.wind_speed_10m[i], h.wind_gusts_10m[i], h.snowfall[i]]);
    }));
    element("days").replaceChildren(...d.time.map((date, i) =>
      row(monthDay.format(Date.parse(date + "T00:00:00+05:30")),
        [d.temperature_2m_min[i], d.temperature_2m_max[i], d.wind_gusts_10m_max[i], d.snowfall_sum[i]])));
    result.hidden = false;
  }

  let active;
  let expiryTimer;
  let expires = 0;
  function clear(message = "") {
    active?.abort();
    active = undefined;
    clearTimeout(expiryTimer);
    result.hidden = true;
    result.querySelector("details").open = false;
    status.textContent = message;
    button.disabled = false;
    button.textContent = "Show forecast";
  }
  function expire() {
    if (!result.hidden && Date.now() >= expires)
      clear("This forecast expired. Request a new one or check IMD below.");
  }

  async function loadForecast() {
    const option = place.selectedOptions[0];
    const { lat, lon } = option.dataset;
    clear("Requesting the " + option.text + " forecast…");
    button.disabled = true;
    const controller = new AbortController();
    active = controller;
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const params = new URLSearchParams({
        latitude: lat, longitude: lon, hourly: Object.keys(hourly).join(","),
        daily: Object.keys(daily).join(","), timezone: "Asia/Kolkata", forecast_days: "7",
      });
      const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params, {
        signal: controller.signal, cache: "no-store", credentials: "omit", redirect: "error",
      });
      if (!response.ok) throw new Error("Forecast unavailable");
      const data = await response.json();
      if (active !== controller || option !== place.selectedOptions[0]) return;
      const now = Date.now();
      const { first, start } = validate(data, option.dataset, now);
      expires = Math.min(first, Math.floor(now / 60000) * 60000 + hour / 2);
      render(data, option, now, first, start, expires);
      expiryTimer = setTimeout(expire, expires - now);
      status.textContent = option.text + " forecast loaded. All times are in IST.";
      button.textContent = "Refresh forecast";
    } catch {
      if (active === controller)
        clear("Forecast unavailable for " + option.text + ". Try again or use the official IMD links below.");
    } finally {
      clearTimeout(timeout);
      if (active === controller) {
        active = undefined;
        button.disabled = false;
      }
    }
  }

  const requested = new URLSearchParams(location.search).get("place");
  if ([...place.options].some((option) => option.value === requested)) place.value = requested;
  place.addEventListener("change", () => clear());
  button.addEventListener("click", loadForecast);
  window.addEventListener("offline", () => {
    if (!result.hidden) status.textContent = "Offline. Showing the last forecast until it expires.";
  });
  window.addEventListener("online", () => {
    if (!result.hidden) status.textContent = "Connection restored. Refresh to check for updates.";
  });
  document.addEventListener("visibilitychange", expire);
  window.addEventListener("pageshow", expire);
  element("app").hidden = false;
})();
