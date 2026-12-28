# RuneFlow — Digital Workers

Independent product website for RuneFlow Digital Workers. Static HTML, CSS and JavaScript, deployed using the existing GitHub Pages configuration and CNAME.

The homepage contains three interactive, synthetic work scenarios. Decisions produce a reviewable text packet; no external system is accessed. Product pages explain persistent workers, shared context, decision evidence, and an OpenAI-compatible execution architecture.

The existing desktop edition checkout is retained as a separate legacy offering. Digital Workers is a prototype, not included in that subscription.

Authors of the Digital Workers concept and reference architecture: Dariush Sabzevari and Carson Masterson.

## Public embedded workspace

`studio/` is a static preview built from the actual RuneFlow dashboard interface (source commit 37801c6b58863bdc8c8d4e5258de4990eba0216c), with checked-in synthetic fixtures. It contains no hosted Site identity, credentials, exported user data or external execution service. The preview shares the design system with the access-controlled workspace while keeping browser state and execution separate.

The preview uses a dedicated `runeflow-public-preview-*` / `runeflow.public-preview.*` browser namespace; migration from other workspaces is disabled. The homepage loads the iframe as the visitor reaches it, with a launch button as a fallback. Navigation remains inside the preview; expansion and a full-tab link are available. Route messages validate both origin and frame source. Synthetic Studio animation pauses off-screen.

## Visual identity and interface

The December 2026 redesign uses an original monochrome RF mark, self-hosted Manrope and Space Grotesk, and a shared neutral interface system. Font licenses ship in `assets/fonts/` and `studio/assets/fonts/`. The homepage keeps the existing interactive workspace and scenario contracts, with keyboard-accessible mobile navigation, reduced-motion support, and an off-screen animation pause.

The public workspace uses `studio/atelier.css` over the existing component styles; its state keys, synthetic fixtures, approval logic, and preview bridge remain isolated. Contact transport behavior is unchanged.

Validation: 23 contact tests, 98 public-workspace regression tests, and browser checks for desktop/mobile layout, worker and room navigation, iframe route synchronization, expanded view/Escape, and dialogs.
