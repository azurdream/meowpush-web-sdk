import { beforeEach, expect, it, vi } from 'vitest';
import { mountChannelSubscribeButton, type ChannelSubscribeButtonOptions } from '../src/ui.js';

const origin = 'https://channels.meowpush.com';
const inviteFragment = '#invite=018f0b7c-1000-7000-8000-000000000002.' + 'a'.repeat(64);
const inviteUrl = `${origin}/i/018f0b7c-1000-7000-8000-000000000001?source=sdk${inviteFragment}`;
const button = () => document.querySelector<HTMLButtonElement>('.mp-connect__button')!;
const label = () => document.querySelector('.mp-connect__face:not(.mp-connect__face--outgoing) .mp-connect__label')!.textContent;

beforeEach(() => {
  document.body.innerHTML = '<form><div id="subscribe"><p>Host content</p></div></form>';
  vi.spyOn(window, 'open').mockReturnValue(null);
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
});

it('opens the normalized public short name from a native button without submitting the form', () => {
  const submit = vi.fn((event: Event) => event.preventDefault());
  document.querySelector('form')!.addEventListener('submit', submit);
  const controller = mountChannelSubscribeButton('#subscribe', { channelSlug: '  News_01  ' });
  expect(button().type).toBe('button');
  expect(label()).toBe('Subscribe in MeowPush');
  expect(window.open).not.toHaveBeenCalled();
  button().click();
  expect(window.open).toHaveBeenCalledExactlyOnceWith(`${origin}/c/news_01`, '_blank', 'noopener,noreferrer');
  expect(submit).not.toHaveBeenCalled();
  controller.destroy();
});

it('gives the full invitation link precedence and keeps its fragment out of the DOM and storage', () => {
  const storage = vi.spyOn(Storage.prototype, 'setItem');
  const controller = mountChannelSubscribeButton('#subscribe', { channelSlug: 'invalid/slug', channelUrl: inviteUrl });
  button().click();
  expect(window.open).toHaveBeenCalledExactlyOnceWith(inviteUrl, '_blank', 'noopener,noreferrer');
  expect(document.body.outerHTML).not.toContain(inviteFragment);
  expect(storage).not.toHaveBeenCalled();
  controller.destroy();
});

it.each([
  {},
  { channelSlug: 'ab' },
  { channelSlug: 'x'.repeat(33) },
  { channelSlug: 'news/latest' },
  { channelUrl: '' },
  { channelUrl: 'https://[invalid' },
  { channelUrl: '/c/news' },
  { channelUrl: 'http://channels.meowpush.com/c/news' },
  { channelUrl: 'https://channels.meowpush.com.example/c/news' },
  { channelUrl: 'https://someone@channels.meowpush.com/c/news' },
  { channelUrl: `${origin}/channels/news` },
  { channelUrl: `${origin}/c/news/other` },
  { channelUrl: 'javascript:alert(1)', channelSlug: 'valid' },
])('rejects invalid destination options (%j) before mounting', (options) => {
  expect(() => mountChannelSubscribeButton('#subscribe', options as ChannelSubscribeButtonOptions))
    .toThrow(expect.objectContaining({ code: 'invalid_options' }));
  expect(document.querySelector('.mp-connect')).toBeNull();
  expect(window.open).not.toHaveBeenCalled();
});

it('updates plain-text labels and restores the current language default', () => {
  let languages = ['zh-CN'];
  vi.spyOn(navigator, 'languages', 'get').mockImplementation(() => languages);
  const host = document.querySelector<HTMLElement>('#subscribe')!;
  const controller = mountChannelSubscribeButton(host, { channelSlug: 'news', label: 'Initial label' });
  const root = host.querySelector<HTMLElement>('.mp-connect')!;
  expect(label()).toBe('Initial label');
  expect(button().getAttribute('aria-label')).toBe('Initial label');
  controller.update({ label: '<b>订阅频道</b>', theme: 'dark', size: 'sm' });
  expect(label()).toBe('<b>订阅频道</b>');
  expect(root.querySelector('b')).toBeNull();
  expect(root.dataset).toMatchObject({ theme: 'dark', size: 'sm' });
  expect(() => controller.update({ label: ' ', locale: 'en' })).toThrow(expect.objectContaining({ code: 'invalid_options' }));
  expect(root.lang).toBe('zh-CN');

  controller.update({ label: undefined, theme: undefined, size: undefined });
  expect(label()).toBe('使用喵 Push 订阅');
  expect(root.dataset).toMatchObject({ theme: 'auto', size: 'md' });
  languages = ['en-US'];
  window.dispatchEvent(new Event('languagechange'));
  expect(label()).toBe('Subscribe in MeowPush');
  controller.update({ locale: 'zh-CN' });
  window.dispatchEvent(new Event('languagechange'));
  expect(label()).toBe('使用喵 Push 订阅');
  expect(button().getAttribute('aria-label')).toBe('使用喵 Push 订阅');
  controller.destroy();
});

it('destroys only the mounted view and detaches its listeners', () => {
  const remove = vi.spyOn(window, 'removeEventListener');
  const controller = mountChannelSubscribeButton('#subscribe', { channelSlug: 'news' });
  const detachedButton = button();
  controller.destroy();
  controller.destroy();
  controller.update({ label: 'After destroy' });
  detachedButton.click();
  window.dispatchEvent(new Event('languagechange'));
  expect(window.open).not.toHaveBeenCalled();
  expect(remove).toHaveBeenCalledWith('languagechange', expect.any(Function));
  expect(document.querySelector('.mp-connect')).toBeNull();
  expect(document.querySelector('#subscribe')!.textContent).toBe('Host content');
});
