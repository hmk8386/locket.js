const test = require("node:test");
const assert = require("node:assert/strict");
const { MomentsModule } = require("../lib/modules/moments");
const { StorageUploadError } = require("../lib/exceptions");

test("uploadImage rejects empty image data before contacting storage", async () => {
  const moments = new MomentsModule({});
  await assert.rejects(
    () => moments.uploadImage(Buffer.alloc(0)),
    (err) => err instanceof StorageUploadError && /empty image/i.test(err.message)
  );
});

test("post throws a clear error when automatic thumbnail extraction returns nothing", async () => {
  const moments = new MomentsModule({});
  moments.extractThumbnail = async () => Buffer.alloc(0);
  await assert.rejects(
    () => moments.post({ video: "clip.mp4" }),
    (err) => err instanceof StorageUploadError && /Could not extract a thumbnail/i.test(err.message)
  );
});
