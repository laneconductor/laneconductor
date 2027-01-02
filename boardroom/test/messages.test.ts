import { describe, expect, test } from 'vitest';
import { ROOMS } from '../shared/api.ts';
import { boardMessage, claudeWebLink, commandMessage, answerMessage, doneMessage, goalMessage, itemMessage, meetingMessage, moveMessage, stepMessage } from '../web/src/online/messages.ts';

const NUMBER = 999_999_999;
const LANE = 'a'.repeat(30);
const REPO = `${'o'.repeat(39)}/${'r'.repeat(100)}`;

describe('the messages of the online page', () => {
  test('what the owner verified closes the track only when nothing else is open or unmerged', () => {
    const message = doneMessage(9);
    expect(message).toContain('I have verified it');
    expect(message).toContain('If nothing else is open in its plan, close the track');
    expect(message).toContain('waits for its measurement');
    expect(message).toContain('Do not close it while something else is open, or while its code waits in a branch that is not merged');
    expect(message).toContain('Write and commit nothing before my yes');
  });

  test('an answer to a question closes nothing', () => {
    const message = answerMessage(9);
    expect(message).toContain('asks me something');
    expect(message).toContain('ask me before you move it');
    expect(message).toContain('Write and commit nothing before my yes');
    expect(message).not.toMatch(/verified|close|\bdone\b/i);
  });

  test('TC-11: the longest of each is under 2,000 characters, in a link too', () => {
    const messages = [...ROOMS.map(meetingMessage), boardMessage, goalMessage, doneMessage(NUMBER), stepMessage(NUMBER), itemMessage(NUMBER), moveMessage(NUMBER, LANE), commandMessage(NUMBER, `/laneconductor:move ${NUMBER} ${LANE}:success`)];
    for (const message of messages) {
      expect(message).toContain('before my yes');
      expect(claudeWebLink(REPO, message).length).toBeLessThan(2000);
    }
  });
});
