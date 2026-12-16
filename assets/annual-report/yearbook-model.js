export const PERSONALITIES = {
  builder: [
    { name: 'The Cozy World Builder', description: 'You build a place one small detail at a time, right down to the light in the window.', tags: ['Warm & Detailed', 'Visual Thinker', 'Consistent'] },
    { name: 'The Detail Collector', description: 'You notice the tiny choices that make a scene feel personal, polished, and unmistakably yours.', tags: ['Observant', 'Precise', 'Patient'] },
    { name: 'The Dream Architect', description: 'You design complete worlds with a mood and identity of their own.', tags: ['Imaginative', 'World Builder', 'Signature Style'] },
  ],
  story: [
    { name: 'The Memory Storyteller', description: 'You find a story in everyday moments, from the first morning light to the last lamp at night.', tags: ['Expressive', 'Narrative Mind', 'Memorable'] },
    { name: 'The Trend Alchemist', description: 'You borrow a familiar idea and give it an unexpected twist of your own.', tags: ['Adaptive', 'Bold', 'Fast Learner'] },
    { name: 'The Cinematic Director', description: 'You think in scenes, pacing, and reveals, shaping every post like a small production.', tags: ['Dramatic', 'Visual Rhythm', 'Ambitious'] },
  ],
  community: [
    { name: 'The Community Spark', description: 'You start with a question and leave a little space for other people to join in.', tags: ['Social', 'Curious', 'Open-minded'] },
    { name: 'The Conversation Keeper', description: 'You bring a thoughtful touch to the little moments that keep a conversation going.', tags: ['Welcoming', 'Thoughtful', 'Reliable'] },
    { name: 'The Platform Pathfinder', description: 'You learn what each platform needs and meet its audience in a different way.', tags: ['Versatile', 'Experimental', 'Audience Aware'] },
  ],
};

export const BONUS_FIELDS = ['showcase_bonus', 'newcomer_bonus', 'referral_newcomer_bonus', 'referral_bonus', 'seraphina_bonus', 'activity_award_bonus', 'other_bonus'];

export function numberOrNull(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function monthName(period, style = 'long') {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return '';
  return new Intl.DateTimeFormat('en', { month: style, timeZone: 'UTC' }).format(new Date(period + '-01T00:00:00Z'));
}

export function coverage(value, eligible, covered, limitations = []) {
  const valid = Number.isInteger(eligible) && eligible > 0 && Number.isInteger(covered) && covered > 0 && covered <= eligible && numberOrNull(value) !== null;
  const count = valid ? covered : 0;
  const total = Number.isInteger(eligible) && eligible > 0 ? eligible : 0;
  const rate = total ? count / total : null;
  return {
    value: valid ? Number(value) : null, eligible_posts: total, covered_posts: count, coverage_rate: rate,
    availability: !count ? 'none' : rate === 1 ? 'complete' : rate >= .8 ? 'high' : rate >= .5 ? 'partial' : 'low',
    limitations
  };
}

export function visibleMetric(metric) {
  const summary = coverage(metric?.value, metric?.eligible_posts, metric?.covered_posts);
  if (summary.coverage_rate < .8 || ['none', 'low', 'partial'].includes(metric?.availability)) return null;
  return summary;
}

export function timeline(months) {
  const active = months.filter(month => month.valid_links > 0).sort((left, right) => left.period.localeCompare(right.period));
  const peakCount = Math.max(0, ...active.map(month => month.valid_links));
  const peaks = active.filter(month => month.valid_links === peakCount);
  let longest = 0;
  let streak = 0;
  let previous = null;
  for (const month of active) {
    const index = Number(month.period.slice(5));
    streak = previous !== null && index === previous + 1 ? streak + 1 : 1;
    longest = Math.max(streak, longest);
    previous = index;
  }
  return { first: active[0] || null, last: active.at(-1) || null, active: active.length, longest, peaks };
}

const signalFamilies = {
  consistency_signal: 'builder',
  cross_platform_signal: 'community',
  video_reach_signal: 'story',
  community_discussion_signal: 'community',
  visual_save_signal: 'builder'
};

export function creatorPersonality(months, platforms, signals = {}) {
  const rhythm = timeline(months);
  const best = platforms[0];
  const tied = best && platforms[1]?.works === best.works;
  const peak = rhythm.peaks[0];
  const scores = { builder: 0, story: 0, community: 0 };
  const evidence = [];
  for (const [key, family] of Object.entries(signalFamilies)) {
    const signal = signals[key];
    if (!signal || signal.basis === 'insufficient' || !numberOrNull(signal.score)) continue;
    scores[family] = Math.max(scores[family], Math.min(1, signal.score) * 2);
    evidence.push(key);
  }
  const questions = [
    {
      kicker: best ? best.name + ' · ' + best.works + (best.works === 1 ? ' approved work' : ' approved works') : 'A new idea',
      question: best ? 'What do you enjoy most about creating for ' + best.name + '?' : 'What makes you want to start a new creation?',
      answers: [
        ['Getting every little detail right', 'builder', 1],
        ['Finding a story worth telling', 'story', 0],
        ['Making someone feel at home', 'community', 1]
      ]
    },
    {
      kicker: peak ? monthName(peak.period) + (rhythm.peaks.length > 1 ? ' · A busy chapter' : ' · Your busiest chapter') : 'Inspiration',
      question: peak ? 'Think back to ' + monthName(peak.period) + '. What kept you creating?' : 'What would bring you back to an unfinished project?',
      answers: [
        ['A world I wanted to finish', 'builder', 2],
        ['A new format I wanted to try', 'story', 1],
        ['An idea from a conversation', 'community', 0]
      ]
    },
    {
      kicker: 'Looking ahead',
      question: 'Which moment would you love to create in 2027?',
      answers: [
        ['A room that feels entirely mine', 'builder', 0],
        ['A reveal timed to the music', 'story', 2],
        ['A first post for a new audience', 'community', 2]
      ]
    }
  ].map(question => ({ ...question, answers: question.answers.map(([label, family, variant]) => ({ label, family, variant })) }));
  const families = Object.keys(scores).sort((left, right) => scores[right] - scores[left]);
  return {
    base_scores: scores, evidence, profiles: PERSONALITIES, questions,
    suggested_family: scores[families[0]] > scores[families[1]] ? families[0] : null,
    strongest_platform: best && !tied ? best.name : null
  };
}

export function resolvePersona(personality, roomIndex, answers) {
  const families = Object.keys(PERSONALITIES);
  if (!Number.isInteger(roomIndex) || roomIndex < 0 || roomIndex >= 9 || answers.length !== 3) return null;
  const roomFamily = families[Math.floor(roomIndex / 3)];
  const roomVariant = roomIndex % 3;
  const scores = { ...personality.base_scores };
  scores[roomFamily] += 1.5;
  const votes = [];
  for (let index = 0; index < answers.length; index++) {
    const vote = personality.questions[index].answers[answers[index]];
    if (!vote) return null;
    scores[vote.family] += 2;
    votes.push(vote);
  }
  const order = [roomFamily, ...votes.map(vote => vote.family)];
  const family = order.reduce((best, candidate) => scores[candidate] > scores[best] ? candidate : best);
  const variants = votes.filter(vote => vote.family === family).map(vote => vote.variant);
  const variant = family === roomFamily && (variants.includes(roomVariant) || !variants.length) ? roomVariant : variants.at(-1) ?? roomVariant;
  return { family, variant, profile: PERSONALITIES[family][variant] };
}
