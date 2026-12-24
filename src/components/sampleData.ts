// SAMPLE DATA ONLY - replaced by your real goals later
const goal = (category: string, title: string, done: boolean, started = true) => ({
  category, title, done, started,
})

export const sampleGoals = [
  goal('education', 'Finish clinical logbook', true),
  goal('education', 'Complete research proposal', false),
  goal('money', 'Track every expense for a month', true),
  goal('money', 'Save an emergency fund', false),
  goal('faith', 'Complete a devotional plan', true),
  goal('faith', 'Keep a prayer journal', true),
  goal('health', 'Exercise 3 times a week', false),
  goal('health', 'Plan balanced weekly meals', false, false),
  goal('relationships', 'Call home every week', true),
  goal('relationships', 'Meet a mentor monthly', false, false),
  goal('personal', 'Give 5 public talks', true),
  goal('personal', 'Read 12 books', false),
]

export const sampleStreak = 6