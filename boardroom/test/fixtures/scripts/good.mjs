// Stands in for the board script: the sample project's tracks, without reading anything.
const track = (folder, lane, lane_status, more = {}) => ({ number: Number(/\d+/.exec(folder)[0]), folder, title: folder, lane, lane_status, depends_on: [], ...more });
console.log(JSON.stringify({
  project: 'sample-project',
  generated_at: '2026-12-30T20:37:00.973Z',
  tracks: [
    track('XX-1-dev-in-plan', 'plan', 'queue'),
    track('XX-2-dev-running', 'implement', 'running'),
    track('XX-3-content-in-backlog', 'backlog', 'queue'),
    track('XX-4-two-types', 'backlog', 'waiting'),
    track('XX-5-no-type', 'review', 'queue'),
    track('XX-6-done-but-waiting', 'done', 'waiting'),
    track('XX-7-finished', 'done', 'success'),
    track('_duplicate-1-dev-in-plan', 'plan', 'queue', { archived: true }),
  ],
}));
