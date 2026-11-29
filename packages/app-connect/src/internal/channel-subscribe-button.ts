import { ConnectError } from '../errors.js';
import type { ButtonPresentationUpdate, ChannelSubscribeButtonController, ChannelSubscribeButtonOptions } from '../types.js';
import { createButtonView, renderButtonAppearance, resolveButtonContainer, validateButtonPresentation } from './button-view.js';
import { CHANNELS_ORIGIN } from './endpoints.js';

function channelDestination(options: ChannelSubscribeButtonOptions): string {
  if (options.channelUrl !== undefined) {
    if (typeof options.channelUrl !== 'string' || !/^https:\/\//i.test(options.channelUrl)) {
      throw new ConnectError('invalid_options');
    }
    let url: URL;
    try {
      url = new URL(options.channelUrl);
    } catch {
      throw new ConnectError('invalid_options');
    }
    if (url.origin !== CHANNELS_ORIGIN || url.username || url.password || !/^\/(?:c|i)\/[^/]+\/?$/.test(url.pathname)) {
      throw new ConnectError('invalid_options');
    }
    // The destination page validates the channel or invite. Keep its query and fragment intact.
    return url.href;
  }

  const slug = typeof options.channelSlug === 'string' ? options.channelSlug.trim().toLowerCase() : '';
  if (!/^[a-z0-9_]{3,32}$/.test(slug)) throw new ConnectError('invalid_options');
  return `${CHANNELS_ORIGIN}/c/${slug}`;
}

/** Mounts a channel button that navigates only on activation. */
export function mountChannelSubscribeButton(
  container: HTMLElement | string,
  options: ChannelSubscribeButtonOptions,
): ChannelSubscribeButtonController {
  const target = resolveButtonContainer(container);
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new ConnectError('invalid_options');
  const { locale, theme, size, label } = options;
  let presentation: ButtonPresentationUpdate = { locale, theme, size, label };
  validateButtonPresentation(presentation);
  let destination: string | undefined = channelDestination(options);
  const view = target.ownerDocument.defaultView;
  const { root, button, content } = createButtonView(target.ownerDocument);

  const render = () => {
    const language = renderButtonAppearance(root, presentation);
    const text = presentation.label ?? (language === 'zh-CN' ? '使用喵 Push 订阅' : 'Subscribe in MeowPush');
    content.render(text, 'logo');
    button.setAttribute('aria-label', text);
  };
  const onLanguageChange = () => {
    if (presentation.locale === undefined || presentation.locale === 'auto') render();
  };
  const onClick = () => {
    if (destination !== undefined) view?.open(destination, '_blank', 'noopener,noreferrer');
  };

  target.append(root);
  render();
  button.addEventListener('click', onClick);
  view?.addEventListener('languagechange', onLanguageChange);
  return Object.freeze({
    update(patch: ButtonPresentationUpdate) {
      if (destination === undefined) return;
      validateButtonPresentation(patch);
      presentation = { ...presentation, ...patch };
      render();
    },
    destroy() {
      if (destination === undefined) return;
      destination = undefined;
      button.removeEventListener('click', onClick);
      view?.removeEventListener('languagechange', onLanguageChange);
      content.destroy();
      root.remove();
    },
  });
}
