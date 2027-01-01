// Stands in for a board script that gives the lanes, how far each track is and what to do next.
const track = (folder, lane, lane_status, more = {}) => ({ number: Number(/\d+/.exec(folder)[0]), folder, title: folder, lane, lane_status, depends_on: [], ...more });
console.log(JSON.stringify({
  project: 'sample-project',
  generated_at: '2026-12-30T20:37:00.973Z',
  lanes: ['backlog', 'plan', 'implement', 'review', 'quality-gate', 'done'],
  tracks: [
    track('XX-1-dev-in-plan', 'plan', 'queue', { progress: 25, action: { c: '/laneconductor:plan 1', w: 'ready to plan' } }),
    track('XX-2-dev-running', 'implement', 'running', { progress: 60, action: { c: null, w: 'Phase 2 of 3' } }),
    track('XX-3-content-in-backlog', 'backlog', 'queue', { action: { c: null, w: 'parked in the backlog' } }),
    track('XX-5-no-type', 'planning', 'success', { action: { c: '/laneconductor:implement 5', w: 'ready to build from its plan' } }),
    track('XX-6-done-but-waiting', 'done', 'waiting', { action: { c: '/laneconductor:move 6 done:success', w: 'a pull request is open' } }),
    track('XX-7-finished', 'done', 'success'),
  ],
}));
