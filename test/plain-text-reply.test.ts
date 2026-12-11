import { describe, expect, it } from 'vitest';
import { convertCardAtTagsToPlainText, formatPlainTextReply } from '../src/im/lark/plain-text-reply.js';

describe('plain-text-reply', () => {
  it('converts Card 2.0 <at id=...> tags to Feishu plain-text <at user_id="..."> tags', () => {
    expect(convertCardAtTagsToPlainText('hi <at id=ou_123></at> and <at id="ou_456"></at>'))
      .toBe('hi <at user_id="ou_123"></at> and <at user_id="ou_456"></at>');
  });

  it('keeps conversational text clean in 1:1 DM without prepending redundant user mention', () => {
    const out = formatPlainTextReply({
      text: '  今天天气不错，慢慢来就好。  ',
      mentions: [{ open_id: 'ou_user1', name: 'Kamiyd' }],
      isP2P: true,
    });
    expect(out).toBe('今天天气不错，慢慢来就好。');
  });

  it('inlines named @mentions as native Feishu text <at user_id="..."> tags', () => {
    const out = formatPlainTextReply({
      text: '好的 @Kamiyd 我马上看',
      mentions: [{ open_id: 'ou_user1', name: 'Kamiyd' }],
      isP2P: false,
    });
    expect(out).toBe('好的 <at user_id="ou_user1"></at> 我马上看');
  });

  it('prefixes non-inlined mentions in group chats without duplicating', () => {
    const out = formatPlainTextReply({
      text: '处理完了',
      mentions: [
        { open_id: 'ou_user1', name: 'Kamiyd' },
        { open_id: 'ou_user1', name: 'Kamiyd' },
      ],
      isP2P: false,
    });
    expect(out).toBe('<at user_id="ou_user1"></at> 处理完了');
  });

  it('respects noAutoMention while still allowing forced bot mentions', () => {
    const out = formatPlainTextReply({
      text: '同步给你',
      mentions: [
        { open_id: 'ou_human', name: 'Alice' },
        { open_id: 'ou_bot', name: 'HelperBot' },
      ],
      noAutoMention: true,
      isP2P: false,
      forceBodyMention: id => id === 'ou_bot',
    });
    expect(out).toBe('<at user_id="ou_bot"></at> 同步给你');
  });
});
