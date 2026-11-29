# MiniHomelab

Independent 10-inch rack planning studio. Hardware, rack allocation, Canadian estimates, network topology and purchase checks.

## Run

Serve the repository root with `python3 -m http.server 8080` or enable GitHub Pages with GitHub Actions. No application build dependencies; CI runs model and Chromium regression tests.

## Save and share

Only the private owner URL can create a saved build or administer the theme. A build-specific private edit URL can update that build. Public visitors can experiment locally and export, but cannot save to Supabase. Every saved build starts at v1; successful updates increment its revision independently of the hardware phase. Keep owner and edit links private. Share URLs are unlisted, read-only database access, not authentication.

## Data

Initial catalog and price estimates derive from a November 2026 planning reference. Dated Amazon.ca quotes are imported reference observations, not freshly verified listings. Missing quotes remain unpriced. Rack drawings are schematic, not millimetre-accurate. Compatibility checks are advisory.

See [architecture](docs/architecture.md) for hosting and database setup.
