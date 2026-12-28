import { coverage } from './yearbook-model.js';

export function sampleReport(sample) {
  const starter = sample === 'starter';
  const quiet = sample === 'quiet';
  const tied = sample === 'tied';
  const counts = starter ? [] : quiet ? [1] : tied ? [4, 3, 0, 4] : [8, 12, 14, 16, 18, 24, 17, 11];
  const points = starter ? [] : quiet ? [0] : tied ? [4, 2, 0, 6] : [8, 12, 14, 20, 20, 40, 24, 22];
  const months = counts.map((works, index) => ({
    period: '2026-' + String(13 - counts.length + index).padStart(2, '0'),
    valid_links: works, submitted_links: works + (works > 1 ? 1 : 0), points: points[index]
  }));
  const records = starter ? [] : quiet ? [['Instagram', 1]] : tied ? [['YouTube', 5], ['TikTok', 5], ['Pinterest', 1]] :
    [['TikTok', 42], ['YouTube', 30], ['Instagram', 25], ['Pinterest', 15], ['Reddit', 8]];
  const platforms = records.map(([name, works]) => ({ name, works }));
  const split = starter ? [] : quiet ? [[1]] : tied ? [[2,2,0],[1,1,1],[0,0,0],[2,2,0]] : [
    [2,2,3,1,0], [4,3,2,2,1], [6,3,2,2,1], [6,5,3,1,1],
    [6,5,4,2,1], [8,6,5,3,2], [6,4,4,2,1], [4,2,2,2,1]
  ];
  months.forEach((month, i) => {
    month.platforms = split[i].map((works, j) => ({ name: platforms[j].name, works }))
      .filter(p => p.works).sort((a,b) => b.works - a.works || a.name.localeCompare(b.name));
  });
  const sum = key => months.reduce((total, month) => total + month[key], 0);
  const signal = (basis, score) => ({ basis, score });
  return {
    year: 2026, preview_only: true,
    creator: {
      display_name: sample === 'long' ? 'SunflowerStudioAndFriends 🌻✨' : 'Mira',
      tier: starter || quiet ? 'certified' : 'gold',
      program_joined_at: starter ? null : quiet ? '2026-12-01T00:00:00Z' : '2026-05-18T00:00:00Z'
    },
    months, platforms, community: { active_creator_count: 313 },
    totals: {
      valid_links: sum('valid_links'), submitted_links: sum('submitted_links'), points: starter ? null : sum('points'),
      views: counts.length === 8 ? coverage(482000, 72, 68) : null,
      engagement: counts.length === 8 ? coverage(31800, 48, 42) : null
    },
    personality_signals: counts.length < 3 ? {} : {
      consistency_signal: signal('production_behavior', .67),
      cross_platform_signal: signal('production_behavior', tied ? .42 : .75),
      video_reach_signal: tied ? null : signal('observed_metrics', .9)
    }
  };
}
