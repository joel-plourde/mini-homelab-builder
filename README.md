# MiniHomelab

Independent 10-inch Kubernetes homelab planning studio. Rack visualization, components and BOM, Canadian estimates, WAN scenarios, network topology and engineering decisions.

## Run

Serve the repository root with `python3 -m http.server 8080` or enable GitHub Pages with GitHub Actions. No application build dependencies; CI runs model and Chromium regression tests.

## Test locally

Run the model suite with `node --test tests/model.test.mjs`. For browser tests, run `npm ci`, then either set `CHROMIUM_PATH` to a local Chrome executable or run `npx playwright install chromium --only-shell`. Run `node tests/browser-review.mjs` for the full desktop, phone, and 4K checks. Set `MHL_WRITE_SCREENSHOTS=1` to save routine screenshots; failures already capture screenshots.

GitHub Actions uses runner Chrome when it can launch, with a bounded pinned Chromium fallback. Only the current main revision can publish to Pages.

## Save and share

Only the private owner URL can create a saved build or administer the theme. A build-specific private edit URL can update that build. Public visitors can experiment locally and export, but cannot save to Supabase. Every saved build starts at v1; successful updates increment its revision independently of the hardware phase. Keep owner and edit links private. Share URLs are unlisted, read-only database access, not authentication.

## Reference phases

Phase 1 POC (Mac Studio), Phase 1 first iteration (rack and one node), Phase 2 (external NAS), Phase 3 (HA with NAS) and Phase 4 (external UPS and outdoor Wi-Fi). Start with one optional 1U vented cover, or leave the space open; it is not a device clearance requirement.

Networking shows planned Ethernet port assignments. Open **Physical cabling** to trace endpoint-to-endpoint patching for the selected preset; the view is closed on load. Wiring follows a 2.5 GbE WAN port on the RB5009 and a 10 GbE SFP+ DAC to the CRS310, leaving the second switch SFP+ cage for the NAS. The patch panel is passive. Bell Fibe and Vidéotron Helix are example WAN scenarios; availability is not address-verified. Assembly checkmarks are session-only.

Port references: [RB5009 specifications](https://mikrotik.com/product/rb5009ug_s_in), [CRS310 specifications](https://mikrotik.com/product/crs310_8g_2s_in), [Vidéotron Helix gateway ports](https://www.videotron.com/en/support/internet/equipment/helix-fi-gateway-led-lights), [DeskPi 1U vented cover](https://wiki.deskpi.com/rackmate/accessories/dp-0045-1u-venting-blank-panel/).

Kubernetes icon: [CNCF artwork](https://github.com/cncf/artwork/tree/main/projects/kubernetes).

## Post-quantum cryptography

PQC-first is an accepted architecture decision from the Mac Studio POC: hybrid ML-KEM key exchange, ML-DSA signatures where interoperable, documented classical compatibility exceptions, and no new RSA defaults. Expand **Post-quantum readiness** between the software stack and decision library for the dated upstream capability matrix. See [the decision, references and phased validation roadmap](docs/post-quantum-cryptography.md). These are planned capabilities, not a claim of deployed protection.

## Data

Initial catalog and price estimates derive from a November 2026 planning reference. Dated Amazon.ca quotes are imported reference observations, not freshly verified listings. Missing quotes remain unpriced. Rack drawings are schematic, not millimetre-accurate. Compatibility checks are advisory.

See [architecture](docs/architecture.md) for hosting and database setup.

## Artwork

Platform icons: [Kubernetes](https://raw.githubusercontent.com/cncf/artwork/main/projects/kubernetes/icon/color/kubernetes-icon-color.svg), [Talos Linux](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/talos.svg), [Cilium](https://raw.githubusercontent.com/cncf/artwork/main/projects/cilium/icon/color/cilium_icon-color.svg), [Argo CD](https://raw.githubusercontent.com/cncf/artwork/main/projects/argo/icon/color/argo-icon-color.svg), [Prometheus](https://raw.githubusercontent.com/cncf/artwork/main/projects/prometheus/icon/color/prometheus-icon-color.svg), [Grafana](https://raw.githubusercontent.com/grafana/grafana/main/public/img/grafana_icon.svg), [Loki](https://raw.githubusercontent.com/grafana/grafana/04775ec940c07837bbe8a3f5fb84befb6910989a/public/app/plugins/datasource/loki/img/loki_icon.svg), [cert-manager](https://raw.githubusercontent.com/cncf/artwork/main/projects/cert-manager/icon/color/cert-manager-icon-color.svg), [Longhorn](https://raw.githubusercontent.com/cncf/artwork/main/projects/longhorn/icon/color/longhorn-icon-color.svg), [Tailscale](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/tailscale.svg), [Cloudflare](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/cloudflare.svg). Logos identify the planned or evaluated software, not an affiliation or endorsement.

Expanded platform stack is based on the [organization profile](https://github.com/joel-homelab) and [platform reference](https://github.com/joel-homelab/platform). Additional artwork sources are recorded in `assets/platform-icons.json`.

The Internet Edge uses the [Vidéotron website wordmark](https://www.videotron.com/en). Additional artwork references: [Vidéotron wordmark](https://commons.wikimedia.org/wiki/File:Videotron_2017_logo.png) (Vidéotron, via Wikimedia Commons), [Mac Studio technical specifications](https://www.apple.com/ca/mac-studio/specs/). Platform tooling provenance: [Joel Homelab platform roadmap](https://github.com/joel-homelab/platform).
