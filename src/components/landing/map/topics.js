export const topics = [
  {
    short: 'Probability',
    title: 'Probability',
    question: 'How does new information change the odds?',
    explanation: 'If you know event A occurred, only outcomes inside A are possible. The bright region shows where B and C also occur.',
  },
  {
    short: 'Discrete',
    title: 'Discrete random variables',
    question: 'What can we predict about a random count?',
    explanation: 'Each bar gives the chance of a particular count. In ten independent tosses of a fair coin, five heads is the most likely result.',
  },
  {
    short: 'Continuous',
    title: 'Continuous random variables',
    question: 'How likely is a range of values?',
    explanation: 'The area under the curve gives the probability. For a normal distribution, about 68.3% lies within one standard deviation of the mean.',
  },
  {
    short: 'Sampling',
    title: 'Statistics',
    question: 'How much can a sample tell us?',
    explanation: 'Each dot represents a measurement. The average of the highlighted dots can shift when we draw a new sample from the same population.',
  },
  {
    short: 'Estimation',
    title: 'Estimation',
    question: 'How precise is our estimate?',
    explanation: 'Each interval gives a range of plausible values from one sample. Four of the five include the true mean. Why did one miss?',
  },
  {
    short: 'Testing',
    title: 'Hypothesis testing',
    question: 'When should we doubt a claim?',
    explanation: 'If the claim is true, a result will land in the shaded tails about 5% of the time. In this test, we reject the claim when it does.',
  },
  {
    short: 'Regression',
    title: 'Regression and correlation',
    question: 'How well can one variable predict another?',
    explanation: 'The line explains about 90% of the variation in the observed response. Each vertical gap shows how far a prediction is from the observation.',
  },
];

// Paths between the chapters reflect concepts carried into later work.
export const connections = [[1, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5], [4, 7], [5, 6], [5, 7], [6, 7]];
