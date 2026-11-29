import { ConnectError } from '../errors.js';
import type { ButtonPresentationUpdate } from '../types.js';
import { buttonContent } from './button-content.js';
import { resolveLocale } from './i18n.js';

export function resolveButtonContainer(container: HTMLElement | string): HTMLElement {
  if (typeof document === 'undefined') throw new ConnectError('browser_required');
  let target: HTMLElement | null;
  try {
    target = typeof container === 'string' ? document.querySelector<HTMLElement>(container) : container;
  } catch {
    throw new ConnectError('invalid_options');
  }
  if (!target || !(target instanceof HTMLElement) || /^(INPUT|BUTTON|SELECT|TEXTAREA|IMG)$/.test(target.tagName)) {
    throw new ConnectError('invalid_options');
  }
  return target;
}

export function validateButtonPresentation(value: unknown): asserts value is ButtonPresentationUpdate {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new ConnectError('invalid_options');
  const p = value as Record<string, unknown>;
  if (Object.keys(p).some((key) => !['locale', 'theme', 'size', 'label'].includes(key))) throw new ConnectError('invalid_options');
  if (p.locale !== undefined && !['auto', 'zh-CN', 'en'].includes(p.locale as string)) throw new ConnectError('invalid_options');
  if (p.theme !== undefined && !['auto', 'light', 'dark'].includes(p.theme as string)) throw new ConnectError('invalid_options');
  if (p.size !== undefined && !['sm', 'md'].includes(p.size as string)) throw new ConnectError('invalid_options');
  if (p.label !== undefined && (typeof p.label !== 'string' || !p.label.trim())) throw new ConnectError('invalid_options');
}

export function createButtonView(doc: Document) {
  const root = doc.createElement('div');
  root.className = 'mp-connect';
  const row = doc.createElement('div');
  row.className = 'mp-connect__row';
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'mp-connect__button';
  const content = buttonContent(button);
  row.append(button);
  root.append(row);
  return { root, row, button, content };
}

export function renderButtonAppearance(root: HTMLElement, presentation: ButtonPresentationUpdate) {
  const locale = resolveLocale(presentation.locale, root.ownerDocument.defaultView?.navigator);
  root.lang = locale;
  root.dataset.theme = presentation.theme ?? 'auto';
  root.dataset.size = presentation.size ?? 'md';
  return locale;
}
