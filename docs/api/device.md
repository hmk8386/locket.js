# DeviceProfile

`DeviceProfile` emulates the iPhone metadata used by the Locket client: User-Agent, bundle identifier, installation ID, model information and analytics payload.

```js
const { DeviceProfile } = require("locket.js");

const device = new DeviceProfile({
  autoEmulate: false,
  modelName: "iPhone 15 Pro",
  hardwareModel: "iPhone16,1",
  iosVersion: "18.1.0",
});
```

## Constructor

```js
new DeviceProfile(options)
```

| Option | Default | Description |
|:--|:--|:--|
| `autoEmulate` | `true` | Select a random preset when `true` |
| `installationId` | Generated | 22-character identifier |
| `bundleId` | `"com.locket.Locket"` | Bundle identifier |
| `appVersion` | `"2.68.0"` | App version |
| `buildNumber` | `"2523"` | Build number |
| `modelName` | Preset name | Display model name |
| `iosVersion` | Preset iOS version | iOS version |
| `hardwareModel` | Preset identifier | Hardware model, with or without `hw/` |
| `customUserAgent` | `null` | Custom User-Agent for custom mode |
| `customAnalytics` | `null` | Custom analytics object for custom mode |
| `appcheckToken` | `null` | Static Firebase App Check token (fallback). For rotating tokens, prefer `LocketClient`'s `appcheckProvider` / `setAppCheckProvider()` |
| `instanceIdToken` | `null` | Firebase Instance ID token |

## Properties

| Property | Type | Description |
|:--|:--|:--|
| `autoEmulate` | `boolean` | Whether presets are active |
| `installationId` | `string` | Installation identifier |
| `bundleId` | `string` | Bundle identifier |
| `appVersion` | `string` | App version |
| `buildNumber` | `string` | Build number |
| `modelInfo` | `object` | `{ name, model, hw, ios }` |
| `customUserAgent` | `string \| null` | Custom User-Agent |
| `customAnalytics` | `any` | Custom analytics payload |
| `appcheckToken` | `string \| null` | App Check token |
| `instanceIdToken` | `string \| null` | Instance ID token |

## Getters

### `userAgent`

```js
device.userAgent;
```

Returns `customUserAgent` when custom mode is active and a custom value is set. Otherwise returns:

```text
com.locket.Locket/2.68.0 iPhone/18.1.0 hw/iPhone16_1
```

### `analyticsData`

```js
device.analyticsData;
```

Returns `customAnalytics` when custom mode is active and a custom value is set. Otherwise returns an object with `ios_version`, `installation_id`, `platform: "ios"` and experiment flags.

### `defaultHeaders`

```js
device.defaultHeaders;
```

Returns the headers used by API requests:

| Header | Source |
|:--|:--|
| `User-Agent` | `device.userAgent` |
| `Content-Type` | `"application/json"` |
| `Accept` | `"*/*"` |
| `x-ios-bundle-identifier` | `device.bundleId` |
| `X-Firebase-AppCheck` | `appcheckToken`, when set |
| `Firebase-Instance-Id-Token` | `instanceIdToken`, when set |

`LocketClient.postApi()` may override `X-Firebase-AppCheck` with a fresher token resolved by `AppCheckManager` (provider or DeviceCheck exchange) when one is available; see [App Check tokens](client.md#app-check-tokens).

## Methods

### `setCustomDevice(options)`

```js
device.setCustomDevice({
  modelName: "iPhone 14 Pro",
  hardwareModel: "iPhone15,2",
  iosVersion: "17.6.1",
});
```

Switches to custom mode and updates only the fields present in the options object. Null or missing fields are left unchanged.

### `enableAutoEmulation()`

```js
device.enableAutoEmulation();
```

Returns to preset mode and clears `customUserAgent` and `customAnalytics`.

### `toDict()`

```js
const data = device.toDict();
```

Returns a snake_case representation suitable for the session file:

```js
{
  auto_emulate: true,
  installation_id: "...",
  bundle_id: "com.locket.Locket",
  app_version: "2.68.0",
  build_number: "2523",
  model_info: { name, model, hw, ios },
  custom_user_agent: null,
  custom_analytics: null,
  appcheck_token: null,
  instance_id_token: null
}
```

### `DeviceProfile.fromDict(data)`

```js
const restored = DeviceProfile.fromDict(data);
```

Static factory. Rebuilds a profile from the `toDict()` shape. Passing a falsy value returns a new profile with defaults.

## Presets

The built-in presets are:

- iPhone 13 Pro (`iPhone14,2`, iOS `17.4.1`)
- iPhone 13 (`iPhone14,5`, iOS `17.5.1`)
- iPhone 14 Pro (`iPhone15,2`, iOS `17.6.1`)
- iPhone 14 Pro Max (`iPhone15,3`, iOS `18.0.1`)
- iPhone 15 Pro (`iPhone16,1`, iOS `18.1.0`)

A preset is selected randomly when the profile is constructed with `autoEmulate: true`.

See [Device Emulation](guides/device.md) for practical configuration.
