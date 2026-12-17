# Elysium infrastructure and external threat assessment

**17 December 2026 · [Reviewed on main](https://github.com/dtagent2000/VTES-Elysium/tree/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client) · Client 2.6.192 · Server 2.6.54**

**First priority.** Establish who can change the client served to players, how the operator learns of unexpected changes and how to recover control from a separate trusted device. The delivery check worked in the sample. It answers a narrower question than “Are players receiving the release we approved?”

This is a defensive architecture review. The [manifest](elysium-security-manifest.md), [hosting plan](elysium-hosting-plan.md), [security plan](elysium-security-plan.md) and [operations runbook](elysium-ops-runbook.md) describe the intended service. The provider references explain available controls. The measurements below come from repository code, existing GitHub Actions logs and synthetic offline responses. No provider account, production configuration, live traffic, backup or incident log was inspected. No deployment, network test or change to a running service was made.

## What players depend on

| Path | Documented design | What still requires evidence |
|---|---|---|
| Play | A player connects to Cloudflare. A tunnel carries game traffic to the hosted service. | Which services are published, firewall attachment, connection health and limits during play |
| Administration | Tailscale provides private administration. Provider accounts control hosting and recovery. | Effective access, device approval, account recovery and revocation |
| Delivery | The project releases files from GitHub. A separate scheduled job compares served files with history. | Release approval, deployment identity, expected version and alert delivery |
| Recovery | The server stores table state and named saves. | Which records survive loss of the machine and how long recovery takes |

The order below weighs potential impact on players and the usefulness of the next check. These are review priorities. No incident or active compromise is inferred.

## T1 · Unexpected software reaches players

**Check first with the release owner.** A change in the delivered page can affect everyone loading it. The [workflow](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/.github/workflows/served-check.yml#L14-L40) runs outside the game server. The [comparison](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/served-check.js#L51-L102) checks each file separately against versions in repository history. The repository is a shared dependency of the release and the check.

Seven scheduled runs sampled from 10–16 December each recorded five exact matches. The page reported 2.6.192 each time. These observations establish what the job received at those instants. Scheduled runs can be delayed. [GitHub schedule behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).

| Offline input | Exit | Interpretation |
|---|---|---|
| Current synthetic release B | 0 | All five matched |
| Previous page A with the other four files from B | 0 | Each matched history |
| Page absent from the synthetic history | 1 | Content mismatch |
| Required page unavailable | 2 | Unable to check |

**Decision.** Keep the history check. Record the approved release and file set separately for each deployment, including deliberate rollbacks. Compare the observed set with that record after deployment. A known older file merits a release check. An unexplained mismatch warrants incident handling. An unavailable check warrants a service health check.

**Close when** a reviewer can trace approval through deployment, a stale set is flagged separately from unknown content, and a harmless test alert and a missed check both reach the operator. Review workflow changes and exceptions to branch rules. GitHub allows different treatment of administrators. [GitHub branch protections](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

## T2 · A trusted device or account is lost

**Check first with the account owner.** A recovery mailbox, identity provider or trusted device may be shared across services. Count how many independent recovery options remain if the usual device is lost. Include GitHub, DNS, Cloudflare, Hetzner and Tailscale.

Review both network access and SSH user access. Tailscale supports SSH policy tests. Device approval can hold new devices pending review, with exceptions for pre-approved keys. [Tailscale SSH](https://tailscale.com/docs/features/tailscale-ssh) and [device approval](https://tailscale.com/docs/features/access-control/device-management/device-approval). Prefer phishing-resistant sign-in where supported. [NIST on WebAuthn](https://pages.nist.gov/800-63-4/sp800-63b.html).

**Close when** the owner has verified one intended and one denied access case using policy tests, accounted for trusted devices and service identities, and rehearsed recovery and revocation on paper without the usual device. Check the recovery route before changing access. Keep credentials and device details private.

## T3 · Unintended exposure of the game host

**Verify with the hosting operator.** The documented separation between game traffic and administration is useful if the effective settings agree. Cloudflare Tunnel initiates outbound connections. Hetzner Cloud Firewall evaluates configured traffic rules on the resources to which it is applied. [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/), [firewall rules](https://docs.hetzner.com/cloud/firewalls/overview/) and [firewall assignment](https://docs.hetzner.com/cloud/firewalls/faq/).

**Close when** the operator has compared the intended service inventory with published routes, active connectors, attached cloud firewall rules and host policy. Confirm that administration remains private. Check ownership and renewal of domain and tunnel credentials, including the [tunnel token lifecycle](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/remote-tunnel-permissions/) if remotely managed. Recheck after a rebuild or migration.

## T4 · Players lose service or operating costs rise

**Check with the operator and server maintainer.** Cloudflare provides DDoS protection. For WebSockets, its web application firewall can inspect the initial upgrade request. Once the connection is established, message handling belongs to the application. Counting upgrade requests alone misses in-game work. [Cloudflare DDoS protection](https://developers.cloudflare.com/ddos-protection/) and [WebSocket inspection and metrics](https://developers.cloudflare.com/network/websockets/).

The manifest lists connection and message limits. Their effectiveness under load is unmeasured here. Compare ordinary peak periods with active sockets, message rates, game latency, disconnects, memory and outgoing traffic. Check spending separately. Hetzner documents outgoing traffic overages and email alerts for usage costs. [Hetzner billing](https://docs.hetzner.com/cloud/billing/faq/).

**Close when** the operator has recorded a normal baseline, an acceptable spending threshold and who receives warnings. Use a tabletop exercise to distinguish an edge traffic spike from slow play on established connections. Require a decision for each case, a way to protect ongoing games and a way to confirm that play has recovered.

## T5 · Recover after loss of the host or control of a release

**Check with the operator.** Distinguish a process restart, loss of a machine and loss of trust in a release. Local recovery files can help with the first. For machine loss, decide what data loss is acceptable and which copies will still be accessible. If using Hetzner Backups or Snapshots, separately account for attached Volumes, which those copies exclude. [Hetzner backup scope](https://docs.hetzner.com/cloud/servers/backups-snapshots/overview/).

**Close when** the owner has agreed on a maximum acceptable loss of saved progress and time to reopen play, or explicitly accepted a fresh start. Rehearse restoring a known release and a synthetic named save in an isolated environment. Verify player and spectator views before reopening. Record elapsed time, the age of the restored state and the result. A file listing alone cannot demonstrate recovery.

For suspected unauthorized changes, preserve evidence privately, contain affected delivery, recover control from a trusted device and verify the clean release before resuming play. Determine who needs an update and record what changed after the incident. [NIST incident response guidance](https://csrc.nist.gov/pubs/sp/800/61/r3/final).

## Independent review

1. Inspect these seven scheduled runs and count exact matches for the page and the full set. [Run 1](https://github.com/dtagent2000/VTES-Elysium/actions/runs/48645931879) · [Run 2](https://github.com/dtagent2000/VTES-Elysium/actions/runs/48885354422) · [Run 3](https://github.com/dtagent2000/VTES-Elysium/actions/runs/49024621196) · [Run 4](https://github.com/dtagent2000/VTES-Elysium/actions/runs/49156738909) · [Run 5](https://github.com/dtagent2000/VTES-Elysium/actions/runs/49413239850) · [Run 6](https://github.com/dtagent2000/VTES-Elysium/actions/runs/49691674685) · [Run 7](https://github.com/dtagent2000/VTES-Elysium/actions/runs/49840846996).
2. Repeat T1 offline with an empty fixture repository, two successive commits changing all five placeholder files and a stub for `fetch`. Use the unchanged checker with the fixture branch as its reference. Keep four responses at B, vary only the page as shown and use a synthetic 503 for the last case. The recorded run used Windows, Node 24.24.0 and Git 2.56.1.
3. For each of T1–T5 identify which conclusions the evidence supports, challenge one assumption and leave deployment checks open until privately verified. Report only status and aggregate results publicly. Keep identifiers, policies, raw logs, recovery material and sensitive findings with the operator.

This assessment complements [the client security review](https://github.com/dtagent2000/VTES-Elysium/pull/124). The application and its hosting configuration are unchanged.
