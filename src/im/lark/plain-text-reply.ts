import { applyInlineMentions, type NamedMention } from './inline-mentions.js';

/**
 * Convert Card 2.0 markdown `<at id=ou_xxx></at>` tags into Feishu native
 * plain-text `<at user_id="ou_xxx"></at>` syntax so @mentions render as real
 * mentions inside `msg_type: "text"` bubbles instead of literal XML text.
 */
export function convertCardAtTagsToPlainText(text: string): string {
  return text.replace(/<at\s+id=["']?([A-Za-z0-9_-]+)["']?\s*><\/at>/g, '<at user_id="$1"></at>');
}

export interface FormatPlainTextReplyOptions {
  text: string;
  mentions?: NamedMention[];
  noAutoMention?: boolean;
  /** In 1:1 DMs, avoid prepending redundant `@User` prefixes unless explicitly a bot mention. */
  isP2P?: boolean;
  /** Optional predicate identifying mentions that should still be prefixed in body (e.g. peer bots). */
  forceBodyMention?: (openId: string) => boolean;
}

/**
 * Format a bot reply for Feishu's native `msg_type: "text"` chat bubble.
 * Preserves natural conversational text without wrapping it in an interactive
 * card container while keeping Feishu `<at user_id="...">` mentions intact.
 */
export function formatPlainTextReply(opts: FormatPlainTextReplyOptions): string {
  const raw = opts.text.trim();
  const mentions = opts.mentions ?? [];
  const inlined = applyInlineMentions(raw, opts.noAutoMention ? [] : mentions);
  const body = convertCardAtTagsToPlainText(inlined.text);

  const prefixMentions = [...new Map(
    mentions
      .filter(m => {
        if (!m.open_id || inlined.usedIds.has(m.open_id)) return false;
        if (opts.forceBodyMention?.(m.open_id)) return true;
        return !opts.isP2P && !opts.noAutoMention;
      })
      .map(m => [m.open_id, m] as const),
  ).values()];

  if (prefixMentions.length === 0) return body;
  const prefix = prefixMentions.map(m => `<at user_id="${m.open_id}"></at>`).join(' ');
  return body ? `${prefix} ${body}` : prefix;
}
