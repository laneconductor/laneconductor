// The business-area files of conductor/ (track AM-10161). The same list and template as the skill's setup/templates.md, which a test compares.
/** [file name in conductor/, title, guiding question] */
export const AREAS = [
  ['marketing', 'Marketing', 'Who should hear about this, and where are they?'],
  ['sales', 'Sales', 'Who pays, how much, and how do they buy?'],
  ['partnerships', 'Partnerships', 'Whom outside do we build or sell with?'],
  ['customers', 'Customers', 'Who uses it, and how do they get help?'],
  ['money-and-legal', 'Money and legal', 'What does it cost, what comes in, and what must be signed or allowed?'],
  ['people', 'People', 'Who does the work, and what has no one?'],
];
export const AREA_FILES = AREAS.map(([stem]) => `${stem}.md`);
/** An area file holds what holds now, at most this many lines; work and its detail are tracks. */
export const AREA_MAX_LINES = 80;

/** A new area file. `answer` (one line) goes under the question; without one the question stands alone. */
export function areaMd([, title, question], answer = '') {
  return [
    `# ${title}`, '',
    `> What holds now, at most ${AREA_MAX_LINES} lines. Work goes into tracks, not listed here.`, '',
    '## Who and what', `> ${question}`, ...(answer ? [answer] : []), '',
    '## How we do it', '(not decided yet)', '',
    '## Decisions', '',
  ].join('\n');
}
