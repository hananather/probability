import { CORRELATION_EXAMPLE_STATISTICS as stats } from './correlationExample';

const { meanX: xMean, meanY: yMean, Sxx: sxx, Sxy: sxy, Syy: syy, n } = stats;
const b1 = sxy / sxx;
const b0 = yMean - b1 * xMean;
const sse = syy - sxy * b1;

export const optimalRegression = { b0, b1, xMean, yMean, sxx, sxy, sse, n };
export const predict = (slope, x) => yMean + slope * (x - xMean);

// For lines through the centroid the cross term vanishes at the optimum.
export const squaredError = slope => sse + sxx * (slope - b1) ** 2;
