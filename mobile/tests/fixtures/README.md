# Forecast test scenario

[forecast.mjs](forecast.mjs) supplies synthetic Open-Meteo responses with a fixed India clock. Keep these values out of production data.

1. Start with 0.82 m of snow on the ground and zero new snowfall. Expect 82 cm depth and 0 cm fresh.
2. Remove an hourly value. Confirm affected totals become unknown while complete periods remain visible.
3. Check sunshine and snowfall at midnight. Expand the last day through 22:00–24:00 IST.
4. Switch resorts during a request. A late response must never replace the selected area's data.
5. Advance the clock past expiry and restart offline. Maps and favourites remain available. Forecasts require an explicit reload.

For invitation tests, mock sharing or cancel the share sheet. Never send a real invitation or place an emergency call.
