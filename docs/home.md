<div class="docs-hero">
  <img class="docs-hero__logo" src="_media/logo.svg" alt="locket.js locket mark">
  <h1>locket.js <small>0.0.8</small></h1>
  <p class="docs-hero__tagline">An unofficial Node.js SDK for the private Locket Camera backend.</p>
  <p class="docs-badges">
    <span class="docs-badge docs-badge--npm">npm <strong>locket.js</strong></span>
    <span class="docs-badge docs-badge--version">node <strong>18+</strong></span>
    <span class="docs-badge docs-badge--license">license <strong>PolyForm NC</strong></span>
  </p>
  <div class="install-command">
    <code><span class="install-command__prompt" aria-hidden="true">&gt;</span> npm install locket.js</code>
    <button class="install-command__copy" type="button" data-clipboard-text="npm install locket.js" aria-label="Copy install command" title="Copy to clipboard">
      <svg class="install-command__icon-copy" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
      <svg class="install-command__icon-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
    </button>
  </div>
  <p class="docs-hero__links">
    <a class="primary" href="#/getting-started/quick-start">Get Started</a>
    <a href="https://github.com/hmk8386/locket.js">GitHub</a>
  </p>
</div>

## About

**locket.js** is an unofficial, reverse-engineered Node.js module that lets you interact with the Locket Camera backend from JavaScript. No iOS device is required.

- Object-oriented client with predictable abstractions
- Photo and video moments, feeds and interactions
- Friends, chat and profile management
- Session persistence and device emulation
- Firebase App Check token handling (static token, provider, DeviceCheck exchange) for protected friend endpoints
- Pure JavaScript - no official SDK involved

> locket.js is not affiliated with or endorsed by Locket Camera, Inc. Use it responsibly.

<div class="docs-cards">
  <a class="docs-card" href="#/getting-started/installation">
    <h3>Installation</h3>
    <p>Install the package and check the runtime requirements.</p>
  </a>
  <a class="docs-card" href="#/getting-started/quick-start">
    <h3>Quick Start</h3>
    <p>Sign in and post your first moment in a few lines of code.</p>
  </a>
  <a class="docs-card" href="#/api/client">
    <h3>API Reference</h3>
    <p>Explore the client, session, device and module APIs.</p>
  </a>
</div>

## Installation

Node.js 18 or newer is required.

```bash
npm install locket.js
yarn add locket.js
pnpm add locket.js
bun add locket.js
```

`sharp` ships as a dependency and converts images to WebP. Video compression and thumbnail extraction need FFmpeg instead — bundled by default via the `ffmpeg-static` optional dependency, or a system `ffmpeg` binary. See [Requirements](getting-started/requirements.md) and [Installation](getting-started/installation.md) for details.

## Where to go next

- [Introduction](/introduction) - what this SDK does and does not do
- [Quick Start](getting-started/quick-start.md) - a complete first script
- [Integration Guide](INTEGRATION.md) · [TIếng Việt](INTEGRATION_VI.md) - task-oriented walkthroughs
- [Full API Catalog](FEATURES.md) · [Tiếng Việt](FEATURES_VI.md) - every class and method at a glance
- [Overview (EN)](overview.md) · [Tổng quan (VI)](overview-vi.md) - project overview and quick start

<p class="docs-hero__note">Questions or ideas? Open an issue on <a href="https://github.com/hmk8386/locket.js/issues">GitHub</a>. Released under the PolyForm Noncommercial License 1.0.0.</p>
