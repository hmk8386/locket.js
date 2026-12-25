# Media

The moments module handles image and video preparation, upload and thumbnail generation. Most applications can use `client.moments.post()` directly; the lower-level upload methods are available when you need the hosted URL before creating a moment.

## Uploading an image

```js
const url = await client.moments.uploadImage("photo.jpg");
```

`uploadImage(filePathOrBytes, contentType = "image/webp")` accepts:

- a local file path
- a `Buffer` or `Uint8Array`
- an HTTP(S) URL

Behaviour:

1. Remote URLs are downloaded with browser-like headers. If the first request is rejected, it retries without those headers.
2. When `sharp` is installed, the image is converted to WebP at quality 85.
3. Empty image data (0 bytes) is rejected with `StorageUploadError` before any upload starts.
4. The bytes are uploaded to `locket-img` using Firebase Storage's resumable upload protocol.
5. The method returns a download URL with `alt=media` and a download token.

```text
https://firebasestorage.googleapis.com/v0/b/locket-img/o/users%2F...%2Fthumbnails%2F....webp?alt=media&token=...
```

## Uploading a video

```js
const url = await client.moments.uploadVideo("clip.mp4", {
  autoCompress: true,
  priority: "balanced",
  progressCallback: (percent, message) => {
    console.log(percent, message);
  },
});
```

`uploadVideo(videoPathOrBytes, options)` accepts a local path, a `Buffer`, or an HTTP(S) URL.

| Option | Default | Description |
|:--|:--|:--|
| `contentType` | `"video/mp4"` | Content type stored in Firebase Storage |
| `autoCompress` | `true` | Compress videos at or above the size limit |
| `priority` | `"balanced"` | Compression priority used by `optimizeVideo()` |
| `progressCallback` | `null` | Called as `(percent, message)` during compression |

If the video is **6,291,456 bytes (6 MiB) or larger**:

- with `autoCompress: true`, the SDK runs `optimizeVideo()`
- with `autoCompress: false`, it throws `StorageUploadError` and asks you to compress the file first

The upload uses the `locket-video` bucket and returns a download URL.

## Compression

```js
const compressed = await client.moments.optimizeVideo("clip.mp4", {
  targetSizeBytes: 5650000,
  maxDimension: 1080,
  preserveResolution: true,
  priority: "balanced",
  progressCallback: (percent, message) => console.log(percent, message),
});
```

`optimizeVideo()` returns a `Buffer` containing the encoded video. It requires FFmpeg: `ffmpeg-static` is bundled as an optional dependency and installed by default, and the SDK falls back to `imageio-ffmpeg`, `@ffmpeg-installer/ffmpeg`, or an `ffmpeg` binary on `PATH`. If no working binary is found it throws `StorageUploadError`.

Options:

| Option | Default | Description |
|:--|:--|:--|
| `targetSizeBytes` | `5650000` | Target output size in bytes |
| `maxDimension` | `1080` | Maximum dimension when resolution is not preserved |
| `preserveResolution` | `true` | Keep the source resolution and adjust bitrate instead |
| `priority` | `"balanced"` | `audio`, `video` or `balanced` bitrate allocation |
| `progressCallback` | `null` | Receives `(percent, message)` |

The encoder tries HEVC (`libx265`, tagged `hvc1`) when `preserveResolution` is enabled, the FFmpeg build supports it, and the target video bitrate is at least 200 kbps. Otherwise it falls back to H.264 (`libx264`); very low bitrate targets use H.264 because x265 overshoots the size target there and encodes much more slowly. Audio is encoded as AAC when the source contains an audio stream. For long clips the SDK may lower the target frame rate.

Compression failures throw `StorageUploadError("Video compression failed during encoding.")`.

## Extracting a thumbnail

```js
const thumbnail = await client.moments.extractThumbnail("clip.mp4", 1.0);
```

`extractThumbnail(videoInput, timestampSec = 1.0)` accepts a path, URL or bytes and returns a WebP `Buffer`. If FFmpeg cannot produce a frame, it returns an empty buffer.

`post({ video })` calls this automatically when no `image` is supplied. If extraction returns an empty buffer (usually because FFmpeg is missing), `post()` throws `StorageUploadError` instead of uploading an empty thumbnail; pass an explicit thumbnail via `image` or install FFmpeg.

## Recommended workflow

```js
const { LocketClient } = require("locket.js");

const client = new LocketClient();

async function publishVideo(filePath) {
  const moment = await client.moments.post({
    video: filePath,
    caption: "From the weekend",
    progressCallback: (percent) => {
      if (percent % 10 === 0) console.log(`${percent}%`);
    },
  });

  return moment.canonical_uid || moment.id;
}
```

## Tooling notes

- `sharp` is used for image conversion. If it is unavailable, the SDK uploads the original bytes with the declared content type; this is a fallback, not a guarantee that the image is valid WebP.
- FFmpeg is required for video compression and thumbnail extraction, and is bundled by default via the `ffmpeg-static` optional dependency. If it was skipped during install (`--no-optional`/`--ignore-scripts`), reinstall without those flags or use a system FFmpeg build.
- Storage resumable init/transfer and remote media downloads use the global `fetch` without a timeout, so very large or slow uploads have no SDK-level deadline — enforce your own at the application level if needed. (The SDK's 30-second HTTP helper timeout applies to API/Firestore calls and to the avatar upload.)
- There is no automatic retry for failed storage uploads. Handle `StorageUploadError` in the calling application.
