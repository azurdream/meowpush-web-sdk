import { ConnectError } from './errors.js';
import { createConnector, permittedPage } from './internal/connector.js';
import { browserRuntime, hasBrowserRuntime } from './internal/runtime.js';
import type { ConnectOptions, ConnectResult } from './types.js';
export { ConnectError } from './errors.js';
export type { ConnectErrorCode } from './errors.js';
export type { ApplicationMetadata, AuthorizationPosition, AuthorizationReady, AuthorizationRequired, ConnectOptions, ConnectResult, ConnectState, Locale } from './types.js';
/** Checks the current browser and page origin without opening a window or making a request. */
export function isConnectSupported(): boolean {
  return hasBrowserRuntime() && permittedPage(window);
}

/** Call directly from a user click for popup/tab mode. No work happens during module import. */
export function connect(options: ConnectOptions): Promise<ConnectResult> {
  if (!hasBrowserRuntime()) return Promise.reject(new ConnectError('browser_required'));
  return createConnector(browserRuntime())(options);
}
