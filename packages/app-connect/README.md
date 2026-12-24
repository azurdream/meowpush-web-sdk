# @azurdream/meowpush-app-connect

Connect a web application to MeowPush through explicit user authorization, or add a button that opens a MeowPush channel. Use the built-in connection button or a headless function to receive an application push key. No runtime dependencies. [MeowPush](https://meowpush.com)

## Install

```sh
pnpm add @azurdream/meowpush-app-connect
```

## Check browser support

One-click authorization requires HTTPS or HTTP on `localhost`, `127.0.0.1` or `[::1]`. Always let users enter a push key manually.

`mountButton()` automatically disables the button and shows a localized hint on unsupported pages. To hide both, mount only when the check passes.

For a custom button, call `isConnectSupported()` from the package root or `MeowPushConnect.isConnectSupported()` with the browser script. Hide or disable the button if it returns `false`. The check runs synchronously and returns `false` during SSR, so check again in the browser.

## Connection button

```js
import { mountButton } from '@azurdream/meowpush-app-connect/ui';
import '@azurdream/meowpush-app-connect/styles.css';

const connection = mountButton('#connect-meowpush', {
  application: {
    name: 'Example Service',
    description: 'Receive a notification when a task finishes',
    websiteUrl: 'https://service.example',
    iconUrl: 'https://service.example/icon.png',
  },
  onSuccess({ pushKey }) {
    // Now you get the user authorized push key.
    // Fill out on the form or save it.
  },
});
```

Provide a dedicated container such as `<div id="connect-meowpush"></div>`. The component owns only its inserted nodes and never discovers inputs or submits your form. Each successful authorization creates a new MeowPush Application.

The button handles the authorization window, progress, cancellation and retries. It provides a recovery link if the window is closed or blocked, then returns the push key through `onSuccess`. Call `connection.destroy()` when removing the component or switching account/settings context.

Set `iconUrl` to your service's own publicly accessible HTTPS icon, and replace the example name, description and website with your application's details.

## Channel subscription button

Place a container such as `<div id="subscribe-meowpush"></div>` where the button should appear. The button opens the channel in a new tab so visitors can review it and subscribe on MeowPush.

```js
import { mountChannelSubscribeButton } from '@azurdream/meowpush-app-connect/ui';
import '@azurdream/meowpush-app-connect/styles.css';

const subscription = mountChannelSubscribeButton('#subscribe-meowpush', {
  channelSlug: 'release_notes',
});
```

Supply a `channelSlug` for a short name or `channelUrl` for a complete official HTTPS channel or invitation link. When both are supplied, `channelUrl` takes precedence and its query and fragment are preserved. Copy the full link from MeowPush when sharing an invitation. Use `subscription.destroy()` when removing the component.

## Presentation

Both buttons support `label`, `locale`, `theme` and `size`. Supported locales are `auto`, `zh-CN` and `en`. Themes are `auto`, `light` and `dark`, and sizes are `sm` and `md`. By default, the buttons follow the browser language and system appearance, with English as the language fallback. The subscription defaults are “Subscribe in MeowPush” and “使用喵 Push 订阅”.

Set `label` at mount time or update it when your application language changes. On the connection button, `label` sets the idle text and the built-in labels describe authorization progress and outcomes.

```js
subscription.update({ label: 'Follow release notes' });
subscription.update({ label: undefined }); // Restore the default for the active locale.
connection.update({ label: 'Connect notifications' });
connection.update({ label: undefined });
connection.update({ locale: 'en', theme: 'dark', size: 'sm' });
connection.update({ theme: undefined }); // Restore automatic appearance.
connection.cancel(); // Stop an active operation.
```

Use `update()` to change presentation during an active connection. The stylesheet supports reduced motion, keyboard interaction and accessible status feedback. The button icon needs `img-src https://meowpush.com` in your CSP, and API requests need `connect-src https://accounts.meowpush.com`.

## Custom UI with other frameworks

Use `connect()` inside your own component to fill a settings field after authorization. This React example provides its own controls, handles cancellation and cancels an active request when the component unmounts.

```jsx
import { useEffect, useRef, useState } from 'react';
import { connect, isConnectSupported } from '@azurdream/meowpush-app-connect';

export default function NotificationSettings() {
  const [pushKey, setPushKey] = useState('');
  const [supported, setSupported] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [authorizationUrl, setAuthorizationUrl] = useState('');
  const [error, setError] = useState('');
  const activeRequest = useRef(null);

  useEffect(() => {
    setSupported(isConnectSupported());
    return () => activeRequest.current?.abort();
  }, []);

  async function handleConnect() {
    if (!supported || activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setConnecting(true);
    setError('');

    try {
      const result = await connect({
        application: {
          name: 'Example Service',
          description: 'Receive a notification when a task finishes',
          websiteUrl: 'https://service.example',
          iconUrl: 'https://service.example/icon.png',
        },
        signal: controller.signal,
        onAuthorizationReady: ({ url }) => setAuthorizationUrl(url),
        onAuthorizationRequired: ({ url }) => setAuthorizationUrl(url),
      });
      if (!controller.signal.aborted) setPushKey(result.pushKey);
    } catch {
      if (!controller.signal.aborted) setError('Connection failed. Please try again.');
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null;
      if (!controller.signal.aborted) {
        setConnecting(false);
        setAuthorizationUrl('');
      }
    }
  }

  function handleCancel() {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setConnecting(false);
    setAuthorizationUrl('');
  }

  return (
    <section>
      <label>
        Application push key
        <input
          type="password"
          autoComplete="off"
          value={pushKey}
          onChange={(event) => setPushKey(event.target.value)}
        />
      </label>
      {supported && (
        <button type="button" disabled={connecting} onClick={handleConnect}>
          {connecting ? 'Connecting…' : 'Connect notifications'}
        </button>
      )}
      {supported === false && <p>One-click connection is unavailable here. Enter your push key manually.</p>}
      {connecting && <button type="button" onClick={handleCancel}>Cancel</button>}
      {authorizationUrl && (
        <a href={authorizationUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
          Open authorization page
        </a>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
```

Save `pushKey` through your form's normal submission. Call `connect()` directly from a user interaction so the browser can open the authorization window. `onStateChange` is available for custom progress feedback.

`authorization.mode` supports `popup` (default), `tab`, and `manual`. Manual mode requires `onAuthorizationRequired`. Popup defaults to a requested 680 × 900 window centered near the current browser window. Set `position: 'browser-default'` to use the browser's placement, or provide `width` and `height`.

## Plain script

Load the script and stylesheet from the same CDN release. The following example follows the latest stable release:

```html
<link
  rel="stylesheet"
  href="https://dstatic.meowpush.com/meowpush-app-connect/latest/styles.css"
  crossorigin="anonymous"
>

<label for="meowpush-key">Application push key</label>
<input id="meowpush-key" name="push_key" type="password" autocomplete="off">
<div id="connect-meowpush"></div>

<script
  src="https://dstatic.meowpush.com/meowpush-app-connect/latest/connect.min.js"
  crossorigin="anonymous"
></script>
<script>
  const pushKeyInput = document.querySelector('#meowpush-key');
  const connection = MeowPushConnect.mountButton('#connect-meowpush', {
    application: {
      name: 'Example Service',
      description: 'Receive a notification when a task finishes',
      websiteUrl: 'https://service.example',
      iconUrl: 'https://service.example/icon.png',
    },
    onSuccess({ pushKey }) {
      pushKeyInput.value = pushKey;
      pushKeyInput.dispatchEvent(new Event('input', { bubbles: true }));
    },
  });
</script>
```

The inline script contains your application's setup and callback. Save the filled input through your settings form, and call `connection.destroy()` if you remove its container in a single-page app.

Use the same script and stylesheet for a channel button. Pass the short name or the full link you copied from MeowPush.

```html
<div id="subscribe-meowpush"></div>
<script>
  const subscription = MeowPushConnect.mountChannelSubscribeButton('#subscribe-meowpush', {
    channelUrl: 'https://channels.meowpush.com/c/release_notes',
    label: 'Follow release notes',
  });
</script>
```

The `examples/` directory contains a complete form example. For a pinned build, replace `latest` in both URLs with a released package version such as `1.2.3`. Copy the matching SHA-384 values from that version's `integrity.json` into the HTML `integrity` attributes. Pinned URLs support long-term caching. The `latest` URLs revalidate on reuse.

## Security and errors

Core and UI imports are SSR-safe. `connect()` rechecks the page origin and rejects disallowed origins with `insecure_origin`, including in manual authorization mode. API and authorization origins are fixed to the official MeowPush service. Use HTTPS to protect keys sent to your server, including keys entered manually.

Errors expose stable `ConnectError.code` and `retryable` values, never raw responses, invitations or credentials. Common codes include `network_error`, `request_timeout`, `rate_limited`, `server_unavailable`, `rejected`, `expired`, `invalidated` and `cancelled`. Polling retries transient errors a bounded number of times; creation requests are never automatically replayed after a lost response.

The SDK does not persist credentials or emit global credential events. Never log callback results, invitation URLs or request/response bodies. Your application is responsible for securely saving the returned push key through its existing settings flow. An authorization deadline is not a push-key lifetime. Applications can be revoked through MeowPush application management.
