# Device Emulation

Locket's mobile API expects requests that look like they came from an iOS client. `DeviceProfile` supplies the User-Agent, bundle identifier and analytics payload used by the SDK.

By default, `LocketClient` creates a `DeviceProfile` with `autoEmulate: true`, which selects a random modern iPhone preset.

## Defaults

| Field | Default |
|:--|:--|
| `installationId` | A 22-character random identifier |
| `bundleId` | `com.locket.Locket` |
| `appVersion` | `2.68.0` |
| `buildNumber` | `2523` |
| Model | One of the built-in iPhone presets |
| iOS version | Matches the selected preset |

Built-in presets:

| Model | Hardware identifier | iOS |
|:--|:--|:--|
| iPhone 13 Pro | `iPhone14,2` | `17.4.1` |
| iPhone 13 | `iPhone14,5` | `17.5.1` |
| iPhone 14 Pro | `iPhone15,2` | `17.6.1` |
| iPhone 14 Pro Max | `iPhone15,3` | `18.0.1` |
| iPhone 15 Pro | `iPhone16,1` | `18.1.0` |

## Custom device

```js
const { LocketClient, DeviceProfile } = require("locket.js");

const device = new DeviceProfile({
  autoEmulate: false,
  modelName: "iPhone 15 Pro",
  hardwareModel: "iPhone16,1",
  iosVersion: "18.1.0",
  appVersion: "2.68.0",
  buildNumber: "2523",
});

const client = new LocketClient({
  sessionPath: "locket.js_session.json",
  device,
});

console.log(device.userAgent);
// com.locket.Locket/2.68.0 iPhone/18.1.0 hw/iPhone16_1
```

Use `autoEmulate: false` when you want the value you provide to be used instead of the built-in preset. `hardwareModel` can be written as `iPhone16,1` or `hw/iPhone16_1`.

## DeviceProfile options

| Option | Description |
|:--|:--|
| `autoEmulate` | Use presets (`true`) or custom values (`false`) |
| `installationId` | Override the generated installation ID |
| `bundleId` | iOS bundle identifier |
| `appVersion` / `buildNumber` | Locket client version metadata |
| `modelName` | Display model name |
| `iosVersion` | iOS version string |
| `hardwareModel` | Hardware identifier |
| `customUserAgent` | Replace the generated User-Agent when custom mode is active |
| `customAnalytics` | Replace the generated analytics object when custom mode is active |
| `appcheckToken` | Value for the `X-Firebase-AppCheck` header |
| `instanceIdToken` | Value for the `Firebase-Instance-Id-Token` header |

## Passing device options to the client

You can skip creating a `DeviceProfile` yourself:

```js
const client = new LocketClient({
  sessionPath: "locket.js_session.json",
  autoEmulate: false,
  modelName: "iPhone 14 Pro",
  hardwareModel: "iPhone15,2",
  iosVersion: "17.6.1",
});
```

If both `device` and individual device options are provided, the `device` instance is used. When no `device` instance is provided but a session file at `sessionPath` already contains a saved profile, that persisted profile is loaded and used instead of a freshly generated one, so the installation identity stays stable between runs. An explicitly passed `appcheckToken` still wins over a token stored in that saved profile.

## Switching later

```js
client.setDevice({ autoEmulate: true });

client.setDevice({
  autoEmulate: false,
  modelName: "iPhone 13",
  hardwareModel: "iPhone14,5",
  iosVersion: "17.5.1",
});
```

`setDevice()` updates the existing profile and saves the session. It accepts an options object using the fields above; pass `{ autoEmulate: true }` to return to the built-in presets. It does not take a `DeviceProfile` instance.

## Generated values

### User-Agent

```js
device.userAgent;
// com.locket.Locket/2.68.0 iPhone/18.1.0 hw/iPhone16_1
```

When `autoEmulate` is `false` and `customUserAgent` is set, the custom value is returned instead.

### Analytics

```js
device.analyticsData;
```

The generated object contains `ios_version`, `installation_id`, `platform: "ios"` and a set of experiment flags. When `autoEmulate` is `false` and `customAnalytics` is set, the custom object is used instead.

### Headers

```js
device.defaultHeaders;
```

Includes `User-Agent`, `Content-Type`, `Accept` and `x-ios-bundle-identifier`. When tokens are configured, it also adds:

- `X-Firebase-AppCheck` from `appcheckToken` (a fresher provider/exchanged token from `AppCheckManager` overrides it in `LocketClient.postApi()`; see [App Check tokens](../api/client.md#app-check-tokens))
- `Firebase-Instance-Id-Token` from `instanceIdToken`

## Serialisation

```js
const data = device.toDict();
const restored = DeviceProfile.fromDict(data);
```

`toDict()` uses snake_case keys for the session file (`auto_emulate`, `installation_id`, `bundle_id`, and so on). `fromDict()` accepts the same shape. This is how the device profile survives between runs.

## Why the profile is persisted

The SDK keeps the device profile with the session so that the account uses a consistent installation identity across restarts. Replacing the installation ID or hardware profile unnecessarily can look like a new device to the backend.

Use custom device values only when you have a reason to. The default auto-emulated profile is sufficient for normal SDK usage.
