# Post-quantum cryptography and crypto agility

Status: Accepted (architecture direction), 2026-12-08. Implementation not yet validated on the homelab.

## Decision

Adopt standardized post-quantum cryptography (PQC) from the Mac Studio POC onward. Prefer hybrid ML-KEM key exchange for new TLS and SSH connections and ML-DSA authentication/signatures when supported end to end. Do not introduce RSA as the default; record necessary classical RSA, ECDSA or Ed25519 compatibility exceptions with an owner, reason and review date. Classical elliptic-curve signatures are not PQC. Maintain strong symmetric encryption, algorithm agility, key rotation and offline recovery. Never disable certificate verification to make a PQC experiment work.

NIST FIPS 203 (ML-KEM) addresses key establishment, FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA) address signatures. Prefer X25519MLKEM768 for TLS and mlkem768x25519-sha256 for SSH. Hybrid key exchange protects confidentiality against harvest-now-decrypt-later threats but does not make classical authentication quantum resistant. ML-DSA-65 is a candidate profile, not a final requirement.

## Readiness snapshot, 2026-12-08

These are upstream capabilities and proposed tests, not deployed or verified homelab controls. Use maintained, patched releases rather than pinning to the first supporting version.

| Component | Readiness | Action / evidence |
| --- | --- | --- |
| Kubernetes | Available | v1.33 introduced Go 1.24 hybrid TLS; verify negotiated groups on each API/etcd/client path. CA and service account signatures separate. [Upstream](https://kubernetes.io/blog/2025/07/18/pqc-in-k8s/) |
| Istio / Envoy | Available | v1.27 introduced COMPLIANCE_POLICY=pqc (TLS 1.3 / hybrid KEX); test in dev before enforcing, including mesh and gateways. Certificates separate. [Policy](https://istio.io/latest/docs/reference/commands/pilot-discovery/) |
| OpenBao | Available | v2.7 adds ML-KEM/ML-DSA TLS and ML-DSA PKI/Transit; validate client compatibility and rotation. [Release](https://openbao.org/blog/release-v2-7-0/) |
| MikroTik RouterOS | Available | v7.24 adds hybrid SSH KEX; verify RB5009 and CRS310 with compatible clients. Host/user authentication and HTTPS/VPN separate. [Release](https://forum.mikrotik.com/t/7-24-stable-is-released/272381/1) |
| SOPS / age | Available | SOPS 3.12.1 and age 1.3 support hybrid identities; test talhelper, CI and offline recovery before migrating recipients. [SOPS](https://github.com/getsops/sops/blob/main/CHANGELOG.md) |
| Tailscale | Available | v1.106 hybrid ML-KEM handshakes with compatible peers; signatures remain separate. [Docs](https://tailscale.com/docs/concepts/post-quantum-cryptography) |
| Cloudflare | Available | Hybrid TLS and tunnel capabilities; verify each edge/origin segment independently. [Docs](https://developers.cloudflare.com/ssl/post-quantum-cryptography/) |
| cert-manager | Alpha / evaluate | ML-DSA opt-in work for v1.22; validate release, issuer and consumers before use. [Tracking](https://github.com/cert-manager/cert-manager/issues/8929) |
| Talos | Validate | Verify talosctl and management API TLS negotiation, bootstrap, certificate rotation and recovery. No blanket PQC claim. [Upstream](https://github.com/siderolabs/talos) |
| Argo CD | Validate | Verify TLS/SSH on repo-server and API paths; track PQC commit/signature verification separately. [Upstream](https://github.com/argoproj/argo-cd) |
| Cilium | Evaluate | Compare IPsec and WireGuard and verify actual key protection; no assumed native ML-KEM support. [Docs](https://docs.cilium.io/en/stable/security/network/encryption/) |
| Cosign / Kyverno | Transition | Track ML-DSA support through signing, attestations and admission verification. [Sigstore roadmap](https://blog.sigstore.dev/pqc-sigstore/) |
| Let's Encrypt | Transition | Track public PQC certificate issuance and relying-party interoperability. [Upstream](https://letsencrypt.org/) |
| etcd secret encryption | Retain | Keep the existing 256-bit secretbox design; validate at rest and backup handling. |
| LUKS2 | Retain | Keep strong symmetric disk encryption; verify parameters, key protection and recovery. |

## Roadmap

- POC: inventory crypto, verify hybrid API TLS, test hybrid SOPS/age identities and restore, evaluate OpenBao and Istio PQC, test opt-in cert-manager ML-DSA and Talos API. Keep experimental changes in dev.
- Phase 1 rack: verify both MikroTik SSH handshakes and management authentication; validate Tailscale, Cloudflare and Cilium encryption choices.
- Phase 2 NAS: verify encryption at rest, backup key protection and offline restore.
- Phase 3 HA: evaluate ML-DSA issuance and mTLS, rotation, failover, rollback, signature admission and remaining classical exceptions.
- Phase 4: revisit remaining gaps as upstream support matures.

Proposed, not yet accepted implementation choices: isolated experimental ML-DSA trust chain alongside the compatibility PKI (ECDSA if supported), ML-DSA-65, CycloneDX cryptographic bill of materials (CBOM) and automated negotiation checks. Do not replace the Talos/Kubernetes bootstrap CA until clients and recovery paths are tested. A CBOM should track component/version, endpoint, KEX, signature, symmetric algorithm, validation evidence and migration status.

## Acceptance evidence

Record actual negotiated algorithms on both ends, successful certificate validation, legacy peer failure/fallback behavior, rotation and recovery results. Test larger handshake/certificate sizes across proxies and MTU boundaries. Retain current policy when a dependency cannot safely migrate. Never commit private keys or credentials.

References: [NIST standards](https://csrc.nist.gov/news/2024/postquantum-cryptography-fips-approved), [CycloneDX CBOM](https://cyclonedx.org/capabilities/cbom/).
