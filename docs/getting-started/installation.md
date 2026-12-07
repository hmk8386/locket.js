# Installation

## From npm

```bash
npm install locket.js
```

The current release is `0.0.4`. Verify the installed version:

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

Video uploads use `imageio-ffmpeg` when it is available, otherwise the `ffmpeg` command on `PATH`. To add the package-managed binary:

```bash
npm install imageio-ffmpeg
```

Without either option, image moments still work, but video compression and automatic thumbnail extraction do not.

Next, follow the [Quick Start](getting-started/quick-start.md).
