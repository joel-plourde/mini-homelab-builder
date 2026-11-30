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

## Artwork

Platform icons: [Kubernetes](https://raw.githubusercontent.com/cncf/artwork/main/projects/kubernetes/icon/color/kubernetes-icon-color.svg), [Talos Linux](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/talos.svg), [Cilium](https://raw.githubusercontent.com/cncf/artwork/main/projects/cilium/icon/color/cilium_icon-color.svg), [Argo CD](https://raw.githubusercontent.com/cncf/artwork/main/projects/argo/icon/color/argo-icon-color.svg), [Prometheus](https://raw.githubusercontent.com/cncf/artwork/main/projects/prometheus/icon/color/prometheus-icon-color.svg), [Grafana](https://raw.githubusercontent.com/grafana/grafana/main/public/img/grafana_icon.svg), [Loki](https://raw.githubusercontent.com/grafana/grafana/04775ec940c07837bbe8a3f5fb84befb6910989a/public/app/plugins/datasource/loki/img/loki_icon.svg), [cert-manager](https://raw.githubusercontent.com/cncf/artwork/main/projects/cert-manager/icon/color/cert-manager-icon-color.svg), [Longhorn](https://raw.githubusercontent.com/cncf/artwork/main/projects/longhorn/icon/color/longhorn-icon-color.svg), [Tailscale](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/tailscale.svg), [Cloudflare](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons/cloudflare.svg). Logos identify the planned or evaluated software, not an affiliation or endorsement.

Expanded platform stack is based on the [organization profile](https://github.com/joel-homelab) and [platform reference](https://github.com/joel-homelab/platform). Additional artwork sources are recorded in `assets/platform-icons.json`.

The Internet Edge uses the [Vidéotron website wordmark](https://www.videotron.com/en). Additional artwork references: [Vidéotron wordmark](https://commons.wikimedia.org/wiki/File:Videotron_2017_logo.png) (Vidéotron, via Wikimedia Commons), [Mac Studio technical specifications](https://www.apple.com/ca/mac-studio/specs/). Platform tooling provenance: [Joel Homelab platform roadmap](https://github.com/joel-homelab/platform).
