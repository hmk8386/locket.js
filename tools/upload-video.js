#!/usr/bin/env node
"use strict";

/**
 * Test tool: post a video moment using the local locket.js SDK.
 *
 * Usage:
 *   node tools/upload-video.js <video> [options]
 *
 * Run with --help for the full option list.
 */

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { spawnSync } = require("child_process");
const {
  LocketClient,
  NoteType,
  LocketError,
  AuthenticationError,
  LocketAPIError,
  AppCheckError,
  StorageUploadError,
} = require("..");

const HELP = `Upload a test video moment with locket.js

Usage:
  node tools/upload-video.js <video-path-or-url> [options]

Options:
  -c, --caption <text>        Caption overlay text
      --note-type <name>      Caption preset, e.g. standard, music, location,
                              flex_den_hoi_tho_cuoi or FLEX_DEN_HOI_THO_CUOI
      --icon <emoji>          Emoji icon shown with the caption
      --colors <a,b>          Gradient colors, e.g. "#FF416C,#8A2387"
      --text-color <hex>      Overlay text color, e.g. "#FFFFFFE6"
      --private               Send only to yourself (sent_to_self_only)
      --recipients <uids>     Comma-separated friend UIDs (instead of everyone)
      --thumbnail <path|url>  Custom thumbnail image
      --thumb-time <seconds>  Frame timestamp for auto thumbnail (default: 1)
      --priority <mode>       Compression priority: balanced (default), audio, video
      --no-compress           Refuse videos >= 6 MiB instead of auto-compressing
      --session <path>        Session file (default: locket.js_session.json)
      --email <email>         Login email (or env LOCKET_EMAIL)
      --password <password>   Login password (or env LOCKET_PASSWORD)
  -h, --help                  Show this help

Examples:
  node tools/upload-video.js clip.mp4 --caption "Test video"
  node tools/upload-video.js clip.mp4 --note-type music --private
  node tools/upload-video.js https://example.com/clip.mp4 -c "From URL" --priority audio

If no valid session exists, the tool logs in with --email/--password,
LOCKET_EMAIL/LOCKET_PASSWORD, or prompts interactively. The session is then
saved to disk so later runs skip the login.

FFmpeg is required for automatic thumbnail extraction and video compression
(videos >= 6 MiB). Install a system ffmpeg binary or run:
  npm install ffmpeg-static
`;

function parseArgs(argv) {
  const opts = {
    video: null,
    caption: "",
    noteType: NoteType.STANDARD,
    icon: null,
    colors: null,
    textColor: null,
    isPrivate: false,
    recipients: null,
    thumbnail: null,
    thumbTime: 1,
    priority: "balanced",
    autoCompress: true,
    sessionPath: "locket.js_session.json",
    email: process.env.LOCKET_EMAIL || null,
    password: process.env.LOCKET_PASSWORD || null,
    help: false,
  };
  const positionals = [];

  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    if (!arg.startsWith("-")) {
      positionals.push(arg);
      continue;
    }

    let inline = null;
    const eq = arg.indexOf("=");
    if (arg.startsWith("--") && eq !== -1) {
      inline = arg.slice(eq + 1);
      arg = arg.slice(0, eq);
    }

    const nextValue = (flag) => {
      if (inline !== null) return inline;
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${flag}`);
      return argv[++i];
    };

    switch (arg) {
      case "-h":
      case "--help":
        opts.help = true;
        break;
      case "-c":
      case "--caption":
        opts.caption = nextValue(arg);
        break;
      case "--note-type":
        opts.noteType = nextValue(arg);
        break;
      case "--icon":
        opts.icon = nextValue(arg);
        break;
      case "--colors":
        opts.colors = nextValue(arg)
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean);
        break;
      case "--text-color":
        opts.textColor = nextValue(arg);
        break;
      case "--private":
        opts.isPrivate = true;
        break;
      case "--recipients":
        opts.recipients = nextValue(arg)
          .split(",")
          .map((u) => u.trim())
          .filter(Boolean);
        break;
      case "--thumbnail":
        opts.thumbnail = nextValue(arg);
        break;
      case "--thumb-time": {
        const raw = nextValue(arg);
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 0) {
          throw new Error(`Invalid --thumb-time value: ${raw}`);
        }
        opts.thumbTime = num;
        break;
      }
      case "--priority": {
        const raw = nextValue(arg).toLowerCase();
        if (!["balanced", "audio", "video"].includes(raw)) {
          throw new Error(`Invalid --priority "${raw}" (use balanced, audio or video)`);
        }
        opts.priority = raw;
        break;
      }
      case "--no-compress":
        opts.autoCompress = false;
        break;
      case "--session":
        opts.sessionPath = nextValue(arg);
        break;
      case "--email":
        opts.email = nextValue(arg);
        break;
      case "--password":
        opts.password = nextValue(arg);
        break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (positionals.length > 1) {
    throw new Error(`Unexpected extra arguments: ${positionals.slice(1).join(" ")}`);
  }
  if (positionals.length === 1) opts.video = positionals[0];
  return opts;
}

function resolveNoteType(input) {
  if (!input) return NoteType.STANDARD;
  const raw = String(input).trim();
  if (NoteType[raw]) return NoteType[raw];
  const upper = raw.toUpperCase().replace(/[\s-]+/g, "_");
  if (NoteType[upper]) return NoteType[upper];
  if (Object.values(NoteType).includes(raw)) return raw;
  if (raw.startsWith("caption:")) return raw;
  throw new Error(
    `Unknown --note-type "${input}". Use a NoteType value such as standard, music, location, ` +
      `flex_den_hoi_tho_cuoi, or a constant name such as FLEX_DEN_HOI_THO_CUOI.`
  );
}

function promptLine(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function promptHidden(question) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      promptLine(question).then(resolve);
      return;
    }

    process.stdout.write(question);
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();

    let value = "";
    const cleanup = () => {
      process.stdin.removeListener("keypress", onKeypress);
      if (process.stdin.isTTY) process.stdin.setRawMode(false);
      process.stdin.pause();
    };
    const onKeypress = (str, key) => {
      if (key && key.ctrl && key.name === "c") {
        cleanup();
        process.stdout.write("\n");
        process.exit(130);
      }
      if (key && (key.name === "return" || key.name === "enter")) {
        cleanup();
        process.stdout.write("\n");
        resolve(value);
        return;
      }
      if (key && key.name === "backspace") {
        if (value.length > 0) {
          value = value.slice(0, -1);
          process.stdout.write("\b \b");
        }
        return;
      }
      if (str && !(key && (key.ctrl || key.meta))) {
        const chars = str.replace(/[\r\n]/g, "");
        if (chars) {
          value += chars;
          process.stdout.write("*".repeat(chars.length));
        }
      }
    };
    process.stdin.on("keypress", onKeypress);
  });
}

function makeProgressPrinter() {
  const isTTY = Boolean(process.stderr.isTTY);
  let lastPct = -1;
  return (percent, message) => {
    const pct = Math.max(0, Math.min(100, Number(percent) || 0));
    const msg = message || "Compressing video...";
    if (isTTY) {
      process.stderr.write(`\r\x1b[2K[compress] ${pct}% - ${msg}`);
      if (pct >= 100) process.stderr.write("\n");
    } else if (pct >= 100 || pct - lastPct >= 10) {
      process.stderr.write(`[compress] ${pct}% - ${msg}\n`);
      lastPct = pct;
    }
  };
}

function validateLocalFile(label, value) {
  const resolved = path.resolve(value);
  if (!fs.existsSync(resolved)) {
    throw new Error(`${label} not found: ${resolved}`);
  }
  if (!fs.statSync(resolved).isFile()) {
    throw new Error(`${label} is not a file: ${resolved}`);
  }
  return resolved;
}

function isHttpUrl(value) {
  return /^https?:\/\//i.test(value);
}

function resolveFfmpegBinary() {
  try {
    const p = require("imageio-ffmpeg").getFfmpegExe();
    if (p) return p;
  } catch (e) {}
  try {
    const p = require("ffmpeg-static");
    if (typeof p === "string" && p) return p;
  } catch (e) {}
  try {
    const p = require("@ffmpeg-installer/ffmpeg").path;
    if (typeof p === "string" && p) return p;
  } catch (e) {}
  return "ffmpeg";
}

function isFfmpegAvailable() {
  const bin = resolveFfmpegBinary();
  const probe = spawnSync(bin, ["-version"], { stdio: "ignore" });
  return !probe.error && probe.status === 0;
}

function ffmpegInstallHint() {
  return (
    "FFmpeg is required for automatic thumbnail extraction and video compression, " +
    "but no working ffmpeg binary was found.\n" +
    "Install it with one of:\n" +
    "  winget install Gyan.FFmpeg        (Windows)\n" +
    "  brew install ffmpeg               (macOS)\n" +
    "  sudo apt install ffmpeg           (Debian/Ubuntu)\n" +
    "or install a project-local binary:\n" +
    "  npm install ffmpeg-static\n" +
    "Alternatively pass --thumbnail <image> for a video smaller than 6 MiB."
  );
}

async function authenticate(client, opts) {
  if (client.isAuthenticated()) {
    console.log(`Using saved session (UID: ${client.session.uid})`);
    return;
  }

  let email = opts.email;
  let password = opts.password;

  if (!email) {
    if (!process.stdin.isTTY) {
      throw new AuthenticationError(
        "Not logged in. Provide --email and --password (or set LOCKET_EMAIL / LOCKET_PASSWORD)."
      );
    }
    email = await promptLine("Locket email: ");
  }
  if (!password) {
    if (!process.stdin.isTTY) {
      throw new AuthenticationError(
        "Not logged in. Provide --email and --password (or set LOCKET_EMAIL / LOCKET_PASSWORD)."
      );
    }
    password = await promptHidden("Locket password: ");
  }
  if (!email || !password) {
    throw new AuthenticationError("Email and password are required to log in.");
  }

  console.log("Logging in (session will be saved for later runs)...");
  await client.login(email, password);
  console.log(`Logged in (UID: ${client.session.uid})`);
}

async function run(opts) {
  if (!opts.video) {
    throw new Error("Missing video path or URL. Run with --help for usage.");
  }
  if (opts.isPrivate && opts.recipients && opts.recipients.length > 0) {
    throw new Error("Use either --private or --recipients, not both.");
  }

  const noteType = resolveNoteType(opts.noteType);

  let video = opts.video;
  let needsFfmpeg = !opts.thumbnail;
  if (isHttpUrl(video)) {
    console.log(`Video URL: ${video}`);
    if (opts.autoCompress) needsFfmpeg = true;
  } else {
    video = validateLocalFile("Video", video);
    const sizeBytes = fs.statSync(video).size;
    const sizeMiB = sizeBytes / 1048576;
    console.log(`Video: ${video} (${sizeMiB.toFixed(2)} MiB)`);
    if (sizeBytes >= 6291456) {
      if (opts.autoCompress) {
        console.log("Video is at or above 6 MiB; the SDK will compress it before upload.");
        needsFfmpeg = true;
      } else {
        console.warn("Warning: video is at or above 6 MiB and --no-compress is set; upload may fail.");
      }
    }
  }

  if (needsFfmpeg && !isFfmpegAvailable()) {
    throw new Error(ffmpegInstallHint());
  }

  const client = new LocketClient({ sessionPath: opts.sessionPath });
  await authenticate(client, opts);

  let image = null;
  if (opts.thumbnail) {
    if (isHttpUrl(opts.thumbnail)) {
      image = opts.thumbnail;
      console.log(`Thumbnail URL: ${opts.thumbnail}`);
    } else {
      image = validateLocalFile("Thumbnail", opts.thumbnail);
      console.log(`Thumbnail: ${image}`);
    }
  } else if (opts.thumbTime !== 1) {
    console.log(`Extracting thumbnail at ${opts.thumbTime}s...`);
    const extracted = await client.moments.extractThumbnail(video, opts.thumbTime);
    if (extracted && extracted.length > 0) {
      image = extracted;
    } else {
      console.warn("Warning: could not extract a custom thumbnail frame; letting the SDK try the default.");
    }
  }

  console.log("Posting video moment...");
  const result = await client.moments.post({
    video,
    ...(image ? { image } : {}),
    caption: opts.caption,
    noteType,
    icon: opts.icon,
    colors: opts.colors,
    textColor: opts.textColor,
    isPrivate: opts.isPrivate,
    recipients: opts.recipients,
    autoCompress: opts.autoCompress,
    priority: opts.priority,
    progressCallback: makeProgressPrinter(),
  });

  const data = result && result.data ? result.data : result;
  const momentUid = data && (data.canonical_uid || data.id || data.moment_uid);
  if (momentUid) {
    console.log(`Posted video moment: ${momentUid}`);
  } else {
    console.log("Request finished. Response:");
    console.log(JSON.stringify(data, null, 2));
  }
}

function printError(err) {
  if (err instanceof AppCheckError) {
    console.error(`App Check error: ${err.message}`);
  } else if (err instanceof AuthenticationError) {
    console.error(`Authentication error: ${err.message}`);
  } else if (err instanceof StorageUploadError) {
    console.error(`Upload error: ${err.message}`);
  } else if (err instanceof LocketAPIError) {
    const status = err.statusCode ? ` (HTTP ${err.statusCode})` : "";
    console.error(`Locket API error${status}: ${err.message}`);
  } else if (err instanceof LocketError) {
    console.error(`Locket error: ${err.message}`);
  } else if (err && err.message) {
    console.error(`Error: ${err.message}`);
  } else {
    console.error(err);
  }
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}\n`);
    console.error(HELP);
    process.exitCode = 2;
    return;
  }

  if (opts.help) {
    console.log(HELP);
    return;
  }

  try {
    await run(opts);
  } catch (err) {
    printError(err);
    process.exitCode = 1;
  }
}

main();
