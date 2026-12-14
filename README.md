# DispatchSky
A browser dashboard for comparing delivery windows across 14 Indian hubs.

Open index.html through a static web server. For a local demo run python -m http.server 8000 and open http://localhost:8000. To publish with GitHub Pages, place the files at the repository root and select main and / (root) in Settings > Pages. No build step is needed.

## Demo
Choose Noida. Check the Live or Sample label. Adjust the rain limit, compare the preferred time with Delhi, and inspect the change in the risk driver. Use Trends to examine outliers. Check the next-hour model against persistence before drawing conclusions. The cost simulator uses hypothetical inputs. Read method.html for a worked example.

## Code
- engine.js validates weather series, calculates risk and ranks windows.
- analytics.js manages the map, alerts and local preferences.
- studio.js handles routes, scenarios, trends, local question matching and reports.
- app.js requests forecasts and updates the interface.
- Run node test.js with Node 20+ to test the calculation logic.

## Scope
This static edition uses browser storage. There is no server login, cloud archive or administrator endpoint. No credentials are included. Public road routing does not provide traffic estimates. Optional TomTom access requires the user's own browser-restricted key.

Weather data from Open-Meteo (CC BY 4.0). Map data © OpenStreetMap contributors. Additional dependencies include Leaflet, OSRM and jsPDF.
