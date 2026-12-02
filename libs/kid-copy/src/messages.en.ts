/**
 * Every player-facing string in Flag Rumble (English).
 * Rules (FR-017, FR-018, constitution VI): short, simple words; never shame a wrong answer.
 * Placeholders: {country}, {name}, {n}, {total}, {correct}, {score}, {seconds}.
 */
export const messages = {
  feedback: {
    correct: [
      "Yes! That's {country}!",
      'You got it! {country}!',
      'Great job! {country}!',
      "Super! It's {country}!",
      'Well done! {country}!',
    ],
    miss: [
      'Nice try! This is {country}.',
      'Good guess! This one is {country}.',
      'So close! This is {country}.',
      'Now you know! This is {country}.',
    ],
    timeout: [
      "Time's up! This is {country}.",
      'This one is {country}. Next one!',
      'Here it is: {country}!',
    ],
  },
  streak: {
    3: '3 in a row! 🔥',
    5: '5 in a row! Amazing!',
    10: '10 in a row! Flag champion!',
  },
  summary: {
    title: 'Round done, {name}!',
    score: '{score} points',
    correct: 'You got {correct} out of {total}!',
    perfect: 'Perfect round! You know every flag!',
    zero: "Every flag you see helps you learn! Let's play again!",
    some: 'Great playing! Want to try again?',
    learnTitle: 'Flags to learn',
  },
  nickname: {
    empty: 'Type your name to play!',
    tooLong: 'Pick a shorter name. 12 letters is the most.',
    badChars: 'Use letters and numbers in your name.',
    notAllowed: "Let's pick a different name!",
  },
  ui: {
    appName: 'Flag Rumble',
    nameLabel: 'Your name',
    namePlaceholder: 'Type your name',
    regionLabel: 'Where in the world?',
    difficultyLabel: 'How hard?',
    easy: 'Easy',
    easyHint: 'Famous flags',
    hard: 'Hard',
    hardHint: 'All flags',
    relaxed: 'No timer',
    relaxedHint: 'Take your time',
    sound: 'Sound',
    play: 'Play!',
    next: 'Next',
    quit: 'Stop',
    playAgain: 'Play again',
    changeSettings: 'Change game',
    questionOf: 'Question {n} of {total}',
    flagLabel: 'Flag, question {n} of {total}',
    secondsLeft: '{seconds} seconds left',
    points: '+{score}',
    scoreLabel: 'Score: {score}',
    streakBadge: '{n} in a row',
    correctBadge: 'Correct',
    answerBadge: 'Answer',
  },
  regions: {
    World: 'World',
    Africa: 'Africa',
    Americas: 'Americas',
    Asia: 'Asia',
    Europe: 'Europe',
    Oceania: 'Oceania',
  },
} as const;

export type Messages = typeof messages;
