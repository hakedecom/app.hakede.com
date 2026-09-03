import type { Messages, TranslationValues } from './index';

function resolveMessage(messages: Messages, key: string): unknown {
  return key.split('.').reduce<unknown>((current, segment) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[segment];
  }, messages);
}

export function translate(messages: Messages, key: string, values?: TranslationValues): string {
  const message = resolveMessage(messages, key);

  if (typeof message !== 'string') {
    return key;
  }

  if (!values) {
    return message;
  }

  return Object.entries(values).reduce((result, [token, value]) => {
    return result.replaceAll(`{{${token}}}`, String(value));
  }, message);
}
