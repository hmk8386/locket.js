# Requirements

## Runtime

- **Node.js 18 or newer.** The SDK uses the global `fetch` API and `AbortController`, both available from Node.js 18. The package declares `"node": ">=18"` in `engines`.
- **npm** for installation, or another package manager that can install the package and its dependencies.

Check your version:

```bash
node --version
npm --version
```

## Account

You need a Locket account that can sign in with an email address and password. The implemented login calls Firebase's email/password sign-in endpoint; other sign-in flows are not part of the SDK.

Never commit credentials or a saved session file to source control.

## Package dependencies

The package installs two runtime dependencies:

| Dependency | Used for |
|:--|:--|
| `sharp` | Converting images (including avatars and thumbnails) to WebP |
| `ws` | Real-time chat streaming over WebSocket |

`sharp` ships prebuilt binaries for common platforms. If its installation fails, fix the native dependency before using image uploads. The SDK does attempt to continue without `sharp`, but the resulting upload is not guaranteed to be a valid WebP image.

## Video tools

Video uploads may need **FFmpeg**:

- The SDK tries to load `imageio-ffmpeg` first and use the binary it provides.
- If that package is not installed, it looks for an `ffmpeg` executable on `PATH`.
- If neither is available, video compression and automatic thumbnail extraction cannot run.

System installation examples:

```bash
# macOS
brew install ffmpeg

# Windows (winget)
winget install Gyan.FFmpeg

# Debian / Ubuntu
sudo apt install ffmpeg
```

If you prefer a package-managed binary, install `imageio-ffmpeg` in your project and the SDK will detect it.

## Filesystem

The SDK writes small JSON files to disk:

- **Session file** - tokens plus the device profile. Default: `locket.js_session.json` in the working directory.
- **Posted moments cache** - `my_moments_<uid>.json`, next to the session file.
- **Chat history cache** - `chat_history.json`, next to the session file.

The process needs permission to write to those locations. A custom session path can point somewhere more appropriate for your deployment, such as a secrets directory or a mounted volume. The SDK creates missing parent directories when saving a session.

Add these files to `.gitignore`:

```gitignore
locket.js_session.json
*_session.json
my_moments_*.json
chat_history.json
```

## Network

The SDK talks to several private and Google-hosted services. Your environment needs outbound HTTPS and WSS access to:

- `api.locketcamera.com`
- `identitytoolkit.googleapis.com`
- `securetoken.googleapis.com`
- `firebasestorage.googleapis.com`
- `firestore.googleapis.com`
- `locket.cam` for username invite resolution

Corporate proxies, firewalls or TLS interception can break one of these paths even when the main API is reachable.

## No official API

There is no published Locket Camera API contract. Endpoints, payloads and response shapes were reconstructed from the mobile client. Requirements can change without notice, and no unofficial client can guarantee an account will never be flagged.
