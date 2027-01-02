import { describe, expect, test } from 'vitest';
import { ROOMS } from '../shared/api.ts';
import { boardMessage, claudeWebLink, commandMessage, doneMessage, goalMessage, itemMessage, meetingMessage, moveMessage, stepMessage } from '../web/src/online/messages.ts';

const NUMBER = 999_999_999;
const LANE = 'a'.repeat(30);
const REPO = `${'o'.repeat(39)}/${'r'.repeat(100)}`;

describe('the messages of the online page', () => {
  test('after a step of the owner, the track says where it goes, and not the message', () => {
    const message = doneMessage(9);
    expect(message).toContain('comes from the track itself');
    expect(message).toContain('ask me before you move it');
    expect(message).not.toMatch(/queue|Lane Status/i);
  });

  test('TC-11: the longest of each is under 2,000 characters, in a link too', () => {
    const messages = [...ROOMS.map(meetingMessage), boardMessage, goalMessage, doneMessage(NUMBER), stepMessage(NUMBER), itemMessage(NUMBER), moveMessage(NUMBER, LANE), commandMessage(NUMBER, `/laneconductor:move ${NUMBER} ${LANE}:success`)];
    for (const message of messages) {
      expect(message).toContain('before my yes');
      expect(claudeWebLink(REPO, message).length).toBeLessThan(2000);
    }
  });
});
