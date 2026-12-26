# Installation

## From npm

```bash
npm install locket.js
```

The current release is `1.0.0`. Verify the installed version:

```bash
npm ls locket.js
```

## Package format

`locket.js` is a CommonJS package. The public entry point is `index.js`, and TypeScript declarations are included in `index.d.ts`.

```js
const { LocketClient } = require("locket.js");
```

With TypeScript and `esModuleInterop`, the declarations also support named imports:

```ts
import { LocketClient, DeviceProfile, NoteType } from "locket.js";
```

## From source

```bash
git clone https://github.com/hmk8386/locket.js.git
cd locket.js
npm install
```

The repository is a plain Node.js package with no build step. Run the unit tests with:

```bash
npm test
```

Syntax-check the source with:

```bash
npm run lint
```

## Verify the import

```js
const {
  LocketClient,
  DeviceProfile,
  NoteType,
  ReactionEmoji,
} = require("locket.js");

console.log(typeof LocketClient);     // "function"
console.log(typeof DeviceProfile);    // "function"
console.log(NoteType.MUSIC);          // "music"
console.log(ReactionEmoji.FIRE);      // "🔥"
```

If the import fails, confirm that the package is installed in the same project where the script runs and that you are using Node.js 18 or newer.

## Optional video support

FFmpeg is bundled by default: `ffmpeg-static` is an optional dependency of `locket.js`, so `npm install locket.js` downloads a platform binary automatically (unless `--no-optional` or `--ignore-scripts` is used). The SDK also detects `@ffmpeg-installer/ffmpeg`/`imageio-ffmpeg` if installed, or a system `ffmpeg` command on `PATH`.

If the bundled download was skipped, reinstall without `--no-optional`/`--ignore-scripts`, or install a system FFmpeg. Without any binary, image moments still work, but video compression and automatic thumbnail extraction do not: `post({ video })` throws `StorageUploadError` when it cannot extract the automatic thumbnail unless you supply an explicit thumbnail via `image`.

Next, follow the [Quick Start](getting-started/quick-start.md).
