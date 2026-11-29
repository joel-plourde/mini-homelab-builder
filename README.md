# MiniHomelab

Independent 10-inch Kubernetes homelab planning studio. Rack visualization, components and BOM, Canadian estimates, WAN scenarios, network topology and engineering decisions.

## Run

Serve the repository root with `python3 -m http.server 8080` or enable GitHub Pages with GitHub Actions. No application build dependencies; CI runs model and Chromium regression tests.

## Save and share

Only the private owner URL can create a saved build or administer the theme. A build-specific private edit URL can update that build. Public visitors can experiment locally and export, but cannot save to Supabase. Every saved build starts at v1; successful updates increment its revision independently of the hardware phase. Keep owner and edit links private. Share URLs are unlisted, read-only database access, not authentication.

## Reference phases

POC (Mac Studio), foundation (rack and one node, no NAS or UPS), optional protected storage milestone (2.5), and final HA cluster (3). Bell Fibe and Vidéotron Helix are example WAN scenarios; availability is not address-verified.

Kubernetes icon: [CNCF artwork](https://github.com/cncf/artwork/tree/main/projects/kubernetes).

## Data

Initial catalog and price estimates derive from a November 2026 planning reference. Dated Amazon.ca quotes are imported reference observations, not freshly verified listings. Missing quotes remain unpriced. Rack drawings are schematic, not millimetre-accurate. Compatibility checks are advisory.

See [architecture](docs/architecture.md) for hosting and database setup.
