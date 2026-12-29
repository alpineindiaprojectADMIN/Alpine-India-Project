# Fictional trip for both prototypes

Use **Example Ridge** and a test clock set to India time. Keep this scenario out of public destination records. All times below fall on the same fictional day.

| Time | Action | Expected result |
| --- | --- | --- |
| 08:00 | Save the trip with a meeting point called Blue Sign, a packing item and a lesson reminder. Use a fictional chairlift notice valid from 07:30 until 09:00 and no avalanche bulletin. | Show the notice time and missing bulletin. The pack can reopen without GPS. |
| 08:05 | Load a model snow depth of 0.82 m, a complete 24-hour snowfall series of zeros and a missing hour in the prior day. | Show 82 cm on the ground, 0 cm fresh in the last 24 hours and an unknown 48-hour total. |
| 08:10 | Enable airplane mode, terminate the prototype and open it again. | Show the saved trip, the download time and an offline label. |
| 09:01 | Resume without connectivity. | The lift status is unconfirmed. The earlier forecast is no longer current. Missing warnings still show unknown. |
| 09:05 | Deny location, open Help and try the simulated dial action. | Blue Sign remains available. No call, sharing or rescue confirmation occurs. |
| 09:10 | Delete the trip and restart. | No personal trip items or pending reminder remain. |
