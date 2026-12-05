// Short ideas inspired by James Clear's book "Atomic Habits", written in our own words.
export const TIPS = [
  { t: 'Make it obvious', d: 'Pick a clear cue: a time, a place, or something you already do. "I will read at 8 pm on the sofa" beats "I will read more".' },
  { t: 'Stack it', d: 'Attach the new habit to an existing one: "After I pour my morning coffee, I will write one line in my journal."' },
  { t: 'Start tiny', d: 'If it takes under two minutes, you will actually begin. One page, one push-up, one minute. You can always do more.' },
  { t: 'Never miss twice', d: 'One missed day is a slip. Two in a row starts a new habit, and not the one you want. On a bad day, do the tiny version.' },
  { t: 'Vote for your identity', d: 'Every rep is a small vote for who you are becoming. Think "I am a reader", not "I want to finish a book".' },
  { t: 'Make it satisfying', d: 'Reward yourself right away. Even ticking the box and feeling the progress counts. What feels good gets repeated.' },
  { t: 'Make it easy', d: 'Prepare tonight what you need tomorrow: shoes by the door, book on the pillow. Less friction, more follow-through.' },
  { t: 'Make it attractive', d: 'Pair the habit with something you enjoy, like a favourite playlist only on workout days.' },
];

export const tipOfTheDay = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return TIPS[Math.floor(Date.UTC(y, m - 1, d) / 86400000) % TIPS.length];
};
