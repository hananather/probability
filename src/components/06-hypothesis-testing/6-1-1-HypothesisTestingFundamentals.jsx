"use client";
import React, { useState, useEffect, useRef } from "react";
import * as d3 from "@/utils/d3-utils";
import { 
  VisualizationContainer, 
  VisualizationSection,
  GraphContainer
} from '../ui/VisualizationContainer';
import { Button } from '../ui/button';
import { RangeSlider } from '../ui/RangeSlider';
import { cn } from '../../lib/design-system';
import { useChartWidth } from '@/hooks/useChartWidth';
import { useMathJax } from '../../hooks/useMathJax';
import { SemanticGradientCard, SemanticGradientGrid } from '../ui/patterns/SemanticGradientCard';
import { InterpretationBox } from '../ui/patterns/InterpretationBox';

// A partial tail can round to 1 in floating-point arithmetic.
const formatPValue = (p, entireRange = false) => {
  if (p < 0.0001) return '<0.01%';
  if (p > 0.9999 && !entireRange) return '>99.99%';
  return (p * 100).toFixed(2) + '%';
};

// The two null distributions stay fixed as students flip coins and move the slider.
// Adjacent binomial masses avoid recalculating factorials on each render.
function fairCoinDistribution(n) {
  const masses = [2 ** -n];
  const cumulative = [masses[0]];
  for (let k = 1; k <= n; k++) {
    masses[k] = masses[k - 1] * (n - k + 1) / k;
    cumulative[k] = cumulative[k - 1] + masses[k];
  }
  cumulative[n] = 1;
  return { masses, cumulative };
}

const fairCoin = { 10: fairCoinDistribution(10), 100: fairCoinDistribution(100) };
const calculatePValue = (n, k) => fairCoin[n].cumulative[k];

// While a run is incomplete the null distribution stays in place, unshaded.
const CoinDistribution = React.memo(function CoinDistribution({ n, heads = null, explorer = false }) {
  const svgRef = useRef(null);
  const width = useChartWidth(svgRef, true) || 640;
  const compact = width < 470;
  const height = compact ? 244 : 344;
  const small = n === 10;
  const complete = heads !== null;
  const { masses } = fairCoin[n];
  const zoom = !small && heads >= 30 && heads <= 70;
  const start = zoom ? 30 : 0;
  const end = zoom ? 70 : n;
  const ticks = small ? (compact ? 2 : 1) : zoom ? (compact ? 10 : 5) : 20;
  const left = 42;
  const base = height - 46;
  const right = width - 14;
  const barWidth = (right - left) / (end - start + 1);
  const x = k => left + barWidth * (k - start + 0.5);
  const y = p => base - p * (base - 34) / (small ? 0.25 : 0.08);
  const density = d3.line()
    .x(k => x(k))
    .y(k => y(Math.exp(-0.5 * ((k - 50) / 5) ** 2) / (5 * Math.sqrt(2 * Math.PI))));
  const normal = small ? null : density(d3.range(start, end + 0.5, 0.5));
  const pLabel = complete ? formatPValue(calculatePValue(n, heads), heads === n) : '';
  const observation = complete ? `P(X ≤ ${heads}) ${/^[<>]/.test(pLabel) ? '' : '≈ '}${pLabel}` : 'Expected heads = 5';
  return (
    <figure className="min-w-0">
      <svg
        ref={svgRef} viewBox={`0 0 ${width} ${height}`}
        className="block w-full" role="img"
        aria-label={`Heads in ${n} fair coin flips. ${observation}.`}
      >
        <g fill="#e5e7eb" fontSize={compact ? 11 : 13}>
          <text x={width / 2} y="17" textAnchor="middle" fontSize={compact ? 13 : 16}
            fill={complete ? '#6ee7b7' : '#fcd34d'}>{observation}</text>
          {(small ? [0, 5, 10, 15, 20, 25] : [0, 2, 4, 6, 8]).map(percent => (
            <g key={percent}>
              <line x1={left} x2={right} y1={y(percent / 100)} y2={y(percent / 100)}
                stroke="#9ca3af" opacity={percent === 0 ? 1 : 0.24} />
              <text x={left - 6} y={y(percent / 100) + 4} textAnchor="end">{percent}%</text>
            </g>
          ))}
          {masses.slice(start, end + 1).map((mass, i) => {
            const k = i + start;
            const tail = complete && k <= heads;
            const bar = barWidth * (small ? 0.88 : 0.94);
            return (
              <g key={k}>
                <rect className={tail ? 'bar p-value-bar' : 'bar'}
                  x={x(k) - bar / 2} y={y(mass)} width={bar} height={base - y(mass)}
                  fill={tail ? '#34d399' : '#94a3b8'} opacity={k === heads ? 1 : tail ? 0.8 : 0.55}>
                  <title>{`${k} heads · ${formatPValue(mass)}`}</title>
                </rect>
                {k % ticks === 0 && <text x={x(k)} y={base + 16} textAnchor="middle">{k}</text>}
                {small && barWidth >= 50 && (
                  <text x={x(k)} y={y(mass) - 5} textAnchor="middle">{(mass * 100).toFixed(1)}%</text>
                )}
              </g>
            );
          })}
          {small
            ? <line x1={x(5)} x2={x(5)} y1="34" y2={base} stroke="#fcd34d" strokeWidth="2" strokeDasharray="4 4" />
            : <path d={normal} fill="none" stroke="#fcd34d" strokeWidth="2" />}
          {complete && <line x1={x(heads)} x2={x(heads)} y1="34" y2={base}
            stroke={explorer ? '#fb7185' : '#d1fae5'} strokeWidth="2" strokeDasharray="5 3" />}
          <text x={(left + right) / 2} y={height - 7} textAnchor="middle" fontSize="13">Number of heads</text>
        </g>
      </svg>
      <figcaption className="mt-2 text-sm leading-relaxed text-neutral-300">
        Each bar gives the probability of exactly that many heads in {n} fair flips.{' '}
        {small ? 'The yellow line marks the mean of 5.' : 'The yellow curve is the normal approximation.'}
        {complete && ` The green bars show counts up to and including ${heads}.`}
        {zoom && ' The graph shows 30 to 70 heads. The p-value includes every count from zero.'}
      </figcaption>
    </figure>
  );
});


export default function HypothesisTestingFundamentals() {
  // Use MathJax hook for proper LaTeX rendering
  const contentRef = useMathJax();
  
  // Part A: Small Sample State
  const [smallSampleFlips, setSmallSampleFlips] = useState([]);
  const [isFlippingSmall, setIsFlippingSmall] = useState(false);
  const [currentFlipSmall, setCurrentFlipSmall] = useState(null);
  
  // Part B: Large Sample State
  const [largeSampleFlips, setLargeSampleFlips] = useState([]);
  const [isFlippingLarge, setIsFlippingLarge] = useState(false);
  const [hasRunLargeSample, setHasRunLargeSample] = useState(false);
  
  // Part C: p-value Explorer State
  const [explorerHeads, setExplorerHeads] = useState(50);
  const [showPValueExplorer, setShowPValueExplorer] = useState(false);
  
  
  // Learning progression
  const [revealedSections, setRevealedSections] = useState({
    partA: true,
    partB: false,
    partC: false,
    mathExplanation: false
  });
  
  // Refs for D3 visualizations
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const flipSmallSample = (completeAll) => {
    if (isFlippingSmall || smallSampleFlips.length >= 10) return;
    setIsFlippingSmall(true);
    const flips = [...smallSampleFlips];
    const flip = () => {
      setCurrentFlipSmall('flipping');
      timer.current = setTimeout(() => {
        const result = Math.random() < 0.5 ? 1 : 0;
        flips.push(result);
        setCurrentFlipSmall(result);
        setSmallSampleFlips([...flips]);
        timer.current = setTimeout(() => {
          if (completeAll && flips.length < 10) return flip();
          setCurrentFlipSmall(null);
          setIsFlippingSmall(false);
          if (flips.length === 10) {
            setRevealedSections(prev => ({ ...prev, partB: true, mathExplanation: true }));
          }
        }, completeAll ? 300 : 800);
      }, completeAll ? 200 : 400);
    };
    flip();
  };

  const runLargeSample = () => {
    if (isFlippingLarge || hasRunLargeSample) return;
    setIsFlippingLarge(true);
    const flips = Array.from({ length: 100 }, () => Math.random() < 0.5 ? 1 : 0);
    const reveal = count => {
      setLargeSampleFlips(flips.slice(0, count));
      if (count < 100) {
        timer.current = setTimeout(() => reveal(count + 5), 50);
        return;
      }
      setIsFlippingLarge(false);
      setHasRunLargeSample(true);
      setRevealedSections(prev => ({ ...prev, partC: true }));
      setShowPValueExplorer(true);
    };
    reveal(0);
  };

  // Reset the entire component
  const reset = () => {
    clearTimeout(timer.current);
    setSmallSampleFlips([]);
    setLargeSampleFlips([]);
    setCurrentFlipSmall(null);
    setIsFlippingSmall(false);
    setIsFlippingLarge(false);
    setHasRunLargeSample(false);
    setExplorerHeads(50);
    setShowPValueExplorer(false);
    setRevealedSections({
      partA: true,
      partB: false,
      partC: false,
      mathExplanation: false
    });
  };
  
  const sampleStats = (flips, plannedSize) => {
    const n = flips.length;
    const heads = flips.filter(Boolean).length;
    return {
      n, heads,
      proportion: n ? heads / n : null,
      pValue: n === plannedSize ? calculatePValue(n, heads) : null,
    };
  };
  const smallStats = sampleStats(smallSampleFlips, 10);
  const largeStats = sampleStats(largeSampleFlips, 100);
  const explorerPValue = showPValueExplorer ? calculatePValue(100, explorerHeads) : null;

  return (
    <>
      <VisualizationContainer
      className="!p-3 sm:!p-5 [&_.grid>*]:min-w-0 [&_figure]:m-0"
      title="Hypothesis Testing Fundamentals"
      description="Explore how sample size affects evidence strength in hypothesis testing"
    >
      <div ref={contentRef} className="space-y-8">
        {/* Learning Context Section */}
        <VisualizationSection>
          <InterpretationBox title="Learning Context" theme="blue">
            <p className="text-sm">
              This module introduces the fundamental logic of hypothesis testing—the cornerstone of statistical inference. 
              You will learn to translate research questions into testable hypotheses and understand how sample evidence 
              leads to statistical decisions.
            </p>
            <p className="text-sm mt-2">
              <strong>Prerequisites:</strong> Basic probability, sampling distributions, and the normal distribution.
            </p>
            <p className="text-sm mt-2">
              <strong>Core Question:</strong> How do we use sample data to make decisions about population parameters 
              when we cannot observe the entire population?
            </p>
          </InterpretationBox>
          
          <SemanticGradientGrid title="Learning Objectives" theme="purple">
            <SemanticGradientCard
              title="1. Conceptual Framework"
              description="Understand the logic of hypothesis testing"
              formula={`\\[H_0 \\text{ vs } H_1\\]`}
              note="Master the relationship between null and alternative hypotheses"
              theme="purple"
            />
            <SemanticGradientCard
              title="2. Statistical Evidence"
              description="For a lower-tail test, count outcomes at or below the observed value"
              formula={"\\[P(X \\le x \\mid H_0)\\]"}
              note="Interpret p-values correctly without common misconceptions"
              theme="teal"
            />
            <SemanticGradientCard
              title="3. Sample Size Effects"
              description="Recognize how n affects conclusions"
              formula={`\\[SE = \\frac{\\sigma}{\\sqrt{n}}\\]`}
              note="Same proportion, different n → different evidence strength"
              theme="blue"
            />
            <SemanticGradientCard
              title="4. Decision Framework"
              description="Make statistical decisions systematically"
              formula={`\\[\\text{Reject } H_0 \\text{ if p} \\le \\alpha\\]`}
              note="Balance Type I and Type II error risks"
              theme="green"
            />
          </SemanticGradientGrid>
        </VisualizationSection>
        
        {/* Introduction with enhanced educational content */}
        <VisualizationSection>
          <div className="space-y-6">
            {/* What is Hypothesis Testing? */}
            <div className="bg-gradient-to-br from-purple-900/20 to-purple-800/20 rounded-xl p-6 border border-purple-700/30">
              <h3 className="text-lg font-bold text-purple-300 mb-4">What is Hypothesis Testing?</h3>
              <p className="text-sm text-gray-300 mb-4">
                A hypothesis test compares an observed result with the variation we would expect under a specified model.
              </p>
              
              <div className="bg-purple-900/30 rounded-lg p-4 mb-4">
                <h4 className="text-sm font-semibold text-purple-200 mb-2">How to make a decision</h4>
                <p className="text-xs text-gray-300 leading-relaxed">
                  Before collecting data, choose the hypotheses, sample size, test statistic and significance level α.
                  The p-value is the probability, under the null model, of a test statistic at least as extreme as the
                  one observed in the direction specified by the alternative. Reject the null if the p-value is at most α.
                  This decision can be wrong even when the test is carried out correctly.
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-blue-400 mb-2">In Science:</h4>
                  <ol className="text-xs text-gray-300 space-y-1">
                    <li>1. Form a hypothesis</li>
                    <li>2. Design an experiment</li>
                    <li>3. Collect data</li>
                    <li>4. Analyze results</li>
                    <li>5. Draw conclusions</li>
                  </ol>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-green-400 mb-2">In Statistics:</h4>
                  <ol className="text-xs text-gray-300 space-y-1">
                    <li>1. State <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> and <span dangerouslySetInnerHTML={{ __html: `\\(H_1\\)` }} /></li>
                    <li>2. Choose significance level</li>
                    <li>3. Collect sample data</li>
                    <li>4. Calculate test statistic</li>
                    <li>5. Make decision</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Understanding the Null Hypothesis Framework */}
            <div className="bg-gradient-to-br from-teal-900/20 to-teal-800/20 rounded-xl p-6 border border-teal-700/30">
              <h3 className="text-lg font-bold text-teal-300 mb-3">The Null Hypothesis Framework</h3>
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-teal-200 mb-2">Why Start with the Null?</h4>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    The null hypothesis specifies a baseline. For a fair coin, each independent flip has a 50% chance of heads.
                    We can use that model to calculate how often we would see unusually few heads.
                  </p>
                </div>
                
                <div>
                  <h4 className="text-sm font-semibold text-teal-200 mb-2">What Does "Evidence" Mean?</h4>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    If the alternative predicts fewer heads, we count all results with as few heads as we saw or fewer.
                    A smaller p-value means the result is harder to explain under the fair-coin model.
                  </p>
                </div>
                
                <div className="bg-teal-900/30 rounded-lg p-3">
                  <p className="text-xs text-teal-300">
                    <span className="font-semibold">Key Insight:</span> We never "prove" the null hypothesis is true. We either:
                  </p>
                  <ul className="text-xs text-gray-300 mt-2 ml-4 space-y-1">
                    <li>• Reject it when the p-value is at most α.</li>
                    <li>• Fail to reject it when the p-value exceeds α.</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Why This Matters */}
            <div className="bg-gradient-to-br from-yellow-900/20 to-yellow-800/20 rounded-xl p-6 border border-yellow-700/30">
              <h3 className="text-lg font-bold text-yellow-300 mb-3">Why This Matters</h3>
              <p className="text-sm text-gray-300 mb-3">
                A test helps us weigh two possible explanations for a result.
              </p>
              <div className="grid md:grid-cols-2 gap-3">
                <div className="flex items-start gap-2">
                  <span className="text-yellow-400 mt-1">•</span>
                  <div>
                    <p className="text-sm font-semibold text-yellow-200">Random variation</p>
                    <p className="text-xs text-gray-400">How much variation would we expect under the null?</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-yellow-400 mt-1">•</span>
                  <div>
                    <p className="text-sm font-semibold text-yellow-200">Real effects</p>
                    <p className="text-xs text-gray-400">Does the result support the proposed alternative?</p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                Used in: Medical trials, quality control, A/B testing, scientific research, engineering specifications
              </p>
            </div>

            {/* The Scenario */}
            <div className="text-center space-y-4">
              <h3 className="text-xl font-bold text-white">Our Example: The Coin Fairness Test</h3>
              <p className="text-gray-300 max-w-3xl mx-auto text-sm">
                Could the coin be biased against heads? We plan two separate tests, one with 10 independent flips and one with 100.
                For each test we choose a 5% significance level before flipping.
              </p>
              <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-xl p-6 max-w-2xl mx-auto border border-gray-700">
                <div className="space-y-4">
                  <p className="text-sm font-bold text-blue-400">Step 1: State the Hypotheses</p>
                  <div className="space-y-3">
                    <div className="bg-gray-900/50 rounded-lg p-3">
                      <p className="text-sm text-gray-300">
                        <span className="font-mono text-white bg-blue-700/30 px-2 py-1 rounded" dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} />
                        <span className="ml-2 font-semibold">Null Hypothesis:</span>
                        <span className="ml-2">The coin is fair (<span dangerouslySetInnerHTML={{ __html: `\\(p = 0.5\\)` }} />)</span>
                      </p>
                      <p className="text-xs text-gray-500 mt-1 ml-12">We use this model to calculate the p-value.</p>
                    </div>
                    <div className="bg-gray-900/50 rounded-lg p-3">
                      <p className="text-sm text-gray-300">
                        <span className="font-mono text-white bg-green-700/30 px-2 py-1 rounded" dangerouslySetInnerHTML={{ __html: `\\(H_1\\)` }} />
                        <span className="ml-2 font-semibold">Alternative Hypothesis:</span>
                        <span className="ml-2">The coin is biased against heads (<span dangerouslySetInnerHTML={{ __html: `\\(p < 0.5\\)` }} />)</span>
                      </p>
                      <p className="text-xs text-gray-500 mt-1 ml-12">Only unusually low counts of heads support this alternative.</p>
                    </div>
                  </div>
                  <div className="text-xs text-gray-400 bg-blue-900/20 rounded-lg p-3 mt-4">
                    <span className="font-semibold text-blue-400">Key Insight:</span> We never "prove" <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> is true. 
                    We either find enough evidence to reject it, or we don't.
                  </div>
                </div>
              </div>
            </div>
            
            {/* Why Sample Size Matters - The Core Lesson */}
            <div className="bg-gradient-to-br from-indigo-900/20 to-indigo-800/20 rounded-xl p-6 border border-indigo-700/30">
              <h3 className="text-lg font-bold text-indigo-300 mb-3">The Power of Sample Size</h3>
              <div className="space-y-4">
                <p className="text-sm text-gray-300 leading-relaxed">
                  One of the most important concepts in hypothesis testing is that <span className="font-semibold text-indigo-300">
                  the same observed proportion can give very different p-values depending on sample size</span>. This is because:
                </p>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-indigo-900/30 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-indigo-200 mb-2">Small Samples (n = 10)</h4>
                    <ul className="text-xs text-gray-300 space-y-1">
                      <li>• More variability in the proportion of heads</li>
                      <li>• Need extreme results for significance</li>
                      <li>• Example: 3/10 heads (30%) → p ≈ 0.17 (not significant)</li>
                      <li>• Hard to detect real effects</li>
                    </ul>
                  </div>
                  
                  <div className="bg-indigo-900/30 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-indigo-200 mb-2">Large Samples (n = 100)</h4>
                    <ul className="text-xs text-gray-300 space-y-1">
                      <li>• Less variability in the proportion of heads</li>
                      <li>• Small deviations can be significant</li>
                      <li>• Example: 30/100 heads (30%) → p &lt; 0.001 (significant at 5%)</li>
                      <li>• Can detect subtle effects</li>
                    </ul>
                  </div>
                </div>
                
                <div className="bg-indigo-900/40 rounded-lg p-3">
                  <p className="text-xs text-indigo-300">
                    Both simulations use a fair coin. A rejection in either run is an example of a Type I error.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </VisualizationSection>
        
        {/* Part A: Small Sample */}
        <VisualizationSection
          title="Part A: Small Sample Experiment (n = 10)"
          className={cn(
            "transition-all duration-500",
            revealedSections.partA ? "opacity-100" : "opacity-50"
          )}
        >
          <div className="space-y-6">
            {/* Controls and Statistics Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Coin Flip Controls */}
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-xl p-6 border border-gray-700">
                  <h4 className="text-base font-bold text-gray-200 mb-4">Flip the Coin</h4>
                  
                  {/* Coin visualization */}
                  <div className="flex justify-center mb-6">
                    <div 
                      className={cn(
                        "w-32 h-32 rounded-full flex items-center justify-center",
                        "text-5xl font-bold transition-colors duration-300",
                        "shadow-2xl border-4",
                        currentFlipSmall === 'flipping' && "animate-spin",
                        currentFlipSmall === 1 ? "bg-gradient-to-br from-green-400 to-green-600 text-white border-green-700 animate-flash" : 
                        currentFlipSmall === 0 ? "bg-gradient-to-br from-gray-400 to-gray-600 text-white border-gray-700 animate-flash" : 
                        "bg-gradient-to-br from-gray-600 to-gray-700 text-gray-400 border-gray-600 cursor-pointer"
                      )}
                      style={{ 
                        width: '128px', 
                        height: '128px',
                        minWidth: '128px',
                        minHeight: '128px',
                        maxWidth: '128px',
                        maxHeight: '128px',
                        transform: 'scale(1)'
                      }}
                    >
                      {currentFlipSmall === 'flipping' ? '?' : 
                       currentFlipSmall === 1 ? 'H' : 
                       currentFlipSmall === 0 ? 'T' : '?'}
                    </div>
                  </div>
                  
                  {/* Flip buttons */}
                  <div className="flex flex-wrap gap-3">
                    <Button
                      onClick={() => flipSmallSample(false)}
                      disabled={isFlippingSmall || smallSampleFlips.length >= 10}
                      size="lg"
                      className={cn(
                        "flex-auto min-w-0 h-auto px-3 py-3 whitespace-normal bg-gradient-to-r from-green-500 to-green-600",
                        "hover:from-green-600 hover:to-green-700",
                        "disabled:from-gray-600 disabled:to-gray-700",
                        "text-white font-bold shadow-lg",
                        "transform transition-all duration-200 hover:scale-105"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Flip Once
                      </span>
                    </Button>
                    <Button
                      onClick={() => flipSmallSample(true)}
                      disabled={isFlippingSmall || smallSampleFlips.length >= 10}
                      size="lg"
                      variant="secondary"
                      className={cn(
                        "flex-auto min-w-0 h-auto px-3 py-3 whitespace-normal",
                        "transform transition-all duration-200 hover:scale-105"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                        </svg>
                        Complete All 10
                      </span>
                    </Button>
                  </div>
                  
                  {/* Progress */}
                  <div className="mt-6">
                    <div className="flex flex-wrap justify-between gap-x-2 text-sm text-gray-400 mb-2">
                      <span>Flips: {smallSampleFlips.length}/10</span>
                      <span>Heads: {smallStats.heads}{smallStats.n > 0 && " (" + (smallStats.proportion * 100).toFixed(0) + "%)"}</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-300"
                        style={{ width: `${(smallSampleFlips.length / 10) * 100}%` }}
                      />
                    </div>
                  </div>
                  
                  {/* Flip history */}
                  {smallSampleFlips.length > 0 && (
                    <div className="mt-6">
                      <p className="text-sm text-gray-400 mb-3">Results:</p>
                      <div className="flex gap-2 flex-wrap">
                        {smallSampleFlips.map((flip, i) => (
                          <div
                            key={i}
                            className={cn(
                              "w-10 h-10 rounded-full flex items-center justify-center",
                              "text-sm font-bold transition-all duration-200",
                              flip === 1 ? "bg-green-500/20 text-green-400 border border-green-500/30" : 
                                          "bg-gray-500/20 text-gray-400 border border-gray-500/30"
                            )}
                          >
                            {flip === 1 ? 'H' : 'T'}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Statistics */}
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-xl p-6 border border-gray-700">
                  <h4 className="text-base font-bold text-gray-200 mb-4">Live Statistics</h4>
                  <div className="space-y-3">
                    <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                      <span className="text-gray-400">Sample Size:</span>
                      <span className="font-mono text-white text-base">{smallStats.n}</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                      <span className="text-gray-400">Heads Count:</span>
                      <span className="font-mono text-white text-base">{smallStats.heads}</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                      <span className="text-gray-400">Proportion:</span>
                      <span className="font-mono text-white text-base">{smallStats.n ? (smallStats.proportion * 100).toFixed(1) + "%" : "—"}</span>
                    </div>
                    {smallStats.pValue !== null && (
                      <div className="pt-3 mt-3 border-t border-gray-700">
                        <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                          <span className="text-gray-400">p-value:</span>
                          <span className="font-mono text-lg font-bold text-green-400">
                            {formatPValue(smallStats.pValue, smallStats.heads === 10)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                {smallSampleFlips.length === 10 && (
                  <div className="bg-gradient-to-br from-yellow-900/20 to-yellow-800/20 border border-yellow-700/30 rounded-xl p-4">
                    <p className="text-sm text-yellow-300">
                      <span className="font-bold">Initial Result:</span> With {smallStats.heads} heads in 10 flips, 
                      the p-value is {formatPValue(smallStats.pValue, smallStats.heads === 10)}.
                      {smallStats.pValue <= 0.05 ?
                        " We reject the fair-coin hypothesis at the 5% level." :
                        " We fail to reject the fair-coin hypothesis at the 5% level."}
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            {/* Full-width Distribution Chart */}
            <GraphContainer height="auto">
              <CoinDistribution n={10} heads={smallStats.pValue === null ? null : smallStats.heads} />
            </GraphContainer>
            
            {/* Mathematical Explanation */}
            {revealedSections.mathExplanation && smallSampleFlips.length === 10 && (
              <div className="bg-gradient-to-br from-blue-900/20 to-blue-800/20 border border-blue-700/30 rounded-xl p-3 sm:p-6 space-y-4">
                <h4 className="text-base font-bold text-blue-300 mb-4">Understanding the p-value Calculation</h4>
                
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <p className="text-sm text-gray-300">
                      <span className="font-semibold text-blue-400">Step 1:</span> We use the binomial distribution 
                      because coin flips are independent Bernoulli trials.
                    </p>
                    <div className="bg-gray-800/50 rounded-lg p-3">
                      <div role="region" aria-label="Probability of exactly k heads" tabIndex={0} className="overflow-x-auto font-mono text-sm text-white" dangerouslySetInnerHTML={{ __html: `\\[P(X = k) = \\binom{n}{k} \\times p^k \\times (1-p)^{n-k}\\]` }} />
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <p className="text-sm text-gray-300">
                      <span className="font-semibold text-blue-400">Step 2:</span> Under <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> (fair coin), <span dangerouslySetInnerHTML={{ __html: `\\(p = 0.5\\)` }} />
                    </p>
                    <div className="bg-gray-800/50 rounded-lg p-3">
                      <div role="region" aria-label="Probability of the observed count" tabIndex={0} className="overflow-x-auto font-mono text-sm text-white" dangerouslySetInnerHTML={{ __html: `\\[P(X = ${smallStats.heads} | H_0) = \\binom{10}{${smallStats.heads}} \\times 0.5^{10}\\]` }} />
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 space-y-3">
                  <p className="text-sm text-gray-300">
                    <span className="font-semibold text-blue-400">Step 3:</span> The p-value is the probability 
                    of observing {smallStats.heads} or fewer heads if <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> is true:
                  </p>
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <div role="region" aria-label="Sum of lower-tail probabilities" tabIndex={0} className="overflow-x-auto font-mono text-sm text-white" dangerouslySetInnerHTML={{ __html: `\\[\\text{p-value} = P(X \\leq ${smallStats.heads} | H_0) = \\sum_{i=0}^{${smallStats.heads}} P(X = i)\\]` }} />
                    <p className="font-mono text-xs text-gray-400">
                      = {Array.from({length: smallStats.heads + 1}, (_, i) => 
                        `P(X=${i})`
                      ).join(' + ')}
                    </p>
                    <p className="font-mono text-sm text-green-400 mt-2">
                      = {formatPValue(smallStats.pValue, smallStats.heads === 10)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </VisualizationSection>
        
        {/* Part B: Large Sample */}
        {revealedSections.partB && (
          <VisualizationSection
            title="Part B: Large Sample Experiment (n = 100)"
            className="animate-fadeIn"
          >
            <div className="space-y-6">
              <div className="text-center">
                <p className="text-gray-300 mb-6 text-sm">
                  Take a fresh sample of 100 flips. How does its proportion of heads compare with your first sample?
                </p>
                <Button
                  onClick={runLargeSample}
                  disabled={isFlippingLarge || hasRunLargeSample}
                  size="lg"
                  className={cn(
                    "bg-gradient-to-r from-blue-500 to-blue-600",
                    "hover:from-blue-600 hover:to-blue-700",
                    "disabled:from-gray-600 disabled:to-gray-700",
                    "text-white font-bold shadow-lg max-w-full h-auto whitespace-normal px-3 sm:px-8 py-4",
                    "transform transition-all duration-200 hover:scale-105"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                    </svg>
                    {isFlippingLarge ? "Running Simulation..." : "Run 100 Flips"}
                  </span>
                </Button>
              </div>
              
              {isFlippingLarge && <p className="text-center text-sm text-gray-300">Flips: {largeStats.n}/100</p>}
              {largeStats.pValue !== null && (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Statistics */}
                    <div className="space-y-4">
                      <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-xl p-6 border border-gray-700">
                        <h4 className="text-base font-bold text-gray-200 mb-4">Results</h4>
                        <div className="space-y-3">
                          <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                            <span className="text-gray-400">Sample Size:</span>
                            <span className="font-mono text-white text-base">{largeStats.n}</span>
                          </div>
                          <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                            <span className="text-gray-400">Heads Count:</span>
                            <span className="font-mono text-white text-base">{largeStats.heads}</span>
                          </div>
                          <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                            <span className="text-gray-400">Proportion:</span>
                            <span className="font-mono text-white text-base">{(largeStats.proportion * 100).toFixed(1)}%</span>
                          </div>
                          <div className="pt-3 mt-3 border-t border-gray-700">
                            <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                              <span className="text-gray-400">p-value:</span>
                              <span className="font-mono text-lg font-bold text-green-400">
                                {formatPValue(largeStats.pValue, largeStats.heads === 100)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Comparison */}
                    <div className="space-y-4">
                      <div className="bg-gradient-to-br from-purple-900/20 to-purple-800/20 rounded-xl p-6 border border-purple-700/30">
                        <h4 className="text-base font-bold text-purple-300 mb-4">Your two samples</h4>
                        <div className="space-y-3">
                          <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                            <span className="text-gray-300">{smallStats.heads}/10 heads</span>
                            <span className="font-mono text-white">p-value: {formatPValue(smallStats.pValue, smallStats.heads === 10)}</span>
                          </div>
                          <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                            <span className="text-gray-300">{largeStats.heads}/100 heads</span>
                            <span className="font-mono text-white font-bold text-base">p-value: {formatPValue(largeStats.pValue, largeStats.heads === 100)}</span>
                          </div>
                          <div className="pt-3 mt-3 border-t border-purple-700/30">
                            <p className="text-sm text-purple-200">
                              {largeStats.pValue <= 0.05 ? "We reject" : "We fail to reject"} the fair-coin hypothesis at the 5% level for the 100 flips.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Full-width chart */}
                  <GraphContainer height="auto">
                    <CoinDistribution n={100} heads={largeStats.heads} />
                  </GraphContainer>
                  
                  {/* Key Insight with enhanced explanation */}
                  <div className="bg-gradient-to-br from-blue-900/20 to-blue-800/20 border border-blue-700/30 rounded-xl p-6">
                    <h4 className="text-base font-bold text-blue-300 mb-3">Key Insight: The Power of Sample Size</h4>
                    <p className="text-sm text-gray-300 mb-3">
                      Your simulated proportions can differ. To isolate the effect of sample size, hold the proportion at 30% in both examples.
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <p className="text-xs text-gray-400">3 heads in 10 flips</p>
                        <p className="text-lg font-mono font-bold text-white">p ≈ {formatPValue(calculatePValue(10, 3))}</p>
                      </div>
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <p className="text-xs text-gray-400">30 heads in 100 flips</p>
                        <p className="text-lg font-mono font-bold text-green-400">p ≈ {(calculatePValue(100, 30) * 100).toFixed(4)}%</p>
                      </div>
                    </div>
                    <p className="text-sm text-blue-200">
                      For a fair coin, the proportion of heads varies less across larger samples.
                      Getting 30% heads or fewer is much rarer in 100 flips than in 10.
                    </p>
                  </div>
                </>
              )}
            </div>
          </VisualizationSection>
        )}
        
        {/* Part C: p-value Explorer */}
        {revealedSections.partC && showPValueExplorer && (
          <VisualizationSection
            title="Part C: Interactive p-value Explorer"
            className="animate-fadeIn"
          >
            <div className="space-y-6">
              <p className="text-gray-300 text-center text-sm">
                Explore how the p-value changes as you observe different numbers of heads in 100 flips
              </p>
              
              <GraphContainer height="auto" className="space-y-4">
                <div className="sm:px-8 sm:pt-6">
                    <RangeSlider
                      label="Number of heads (out of 100)"
                      showValue={false}
                      value={explorerHeads}
                      onChange={setExplorerHeads}
                      min={30}
                      max={70}
                      step={1}
                      className="flex-wrap accent-red-500 [&_input]:min-w-0 [&_input]:basis-full"
                    />
                    <div className="flex justify-between text-sm text-gray-400 mt-2">
                      <span>30</span>
                      <span className="font-mono text-white text-base">{explorerHeads}</span>
                      <span>70</span>
                    </div>
                </div>
                <CoinDistribution n={100} heads={explorerHeads} explorer />
              </GraphContainer>
              
              {/* Enhanced p-value interpretation */}
              <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-xl p-6 border border-gray-700">
                <h4 className="text-base font-bold text-gray-200 mb-4">Understanding the p-value</h4>
                <div className="space-y-4">
                  <div className="bg-blue-900/20 rounded-lg p-4 border border-blue-700/30">
                    <p className="text-sm text-blue-300 font-semibold mb-2">What the p-value means:</p>
                    <p className="text-xs text-gray-300">
                      "If the coin were truly fair, what's the probability of seeing {explorerHeads} or fewer heads in 100 flips?"
                    </p>
                  </div>
                  
                  <div className="space-y-3">
                    <p className="text-sm text-gray-300">
                      With {explorerHeads} heads in 100 flips:
                    </p>
                    <p className="text-sm">
                      <span className="text-gray-400">p-value: </span>
                      <span className="font-mono text-lg text-white font-bold">
                        {formatPValue(explorerPValue)}
                      </span>
                    </p>
                    <p className="text-sm font-semibold">
                      {explorerPValue <= 0.05 ? "Reject" : "Fail to reject"} the fair-coin hypothesis at the 5% level.
                    </p>
                  </div>
                  
                  {/* Common thresholds */}
                  <div className="bg-gray-900/50 rounded-lg p-3">
                    <p className="text-xs font-semibold text-gray-400 mb-2">Common significance levels:</p>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-400">α = 0.05 (5%)</span>
                        <span className="text-gray-300">Standard in most fields</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-400">α = 0.01 (1%)</span>
                        <span className="text-gray-300">More stringent</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-400">α = 0.001 (0.1%)</span>
                        <span className="text-gray-300">Very stringent</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </VisualizationSection>
        )}
        
        {/* Enhanced Summary with Common Misconceptions */}
        {revealedSections.partC && (
          <>
            <VisualizationSection className="bg-gradient-to-br from-purple-900/20 to-purple-800/20 border border-purple-700/30">
              <div className="space-y-4">
                <h3 className="text-base font-bold text-purple-300">Key Takeaways</h3>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <span className="text-purple-400 text-lg">1.</span>
                    <p className="text-sm text-gray-300">
                      The p-value here is the probability of this many heads or fewer if <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> were true
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-purple-400 text-lg">2.</span>
                    <p className="text-sm text-gray-300">
                      Sample size dramatically affects our ability to detect deviations from <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} />
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-purple-400 text-lg">3.</span>
                    <p className="text-sm text-gray-300">
                      Small p-values provide evidence against <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} />, but don't prove <span dangerouslySetInnerHTML={{ __html: `\\(H_1\\)` }} /> is true
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-purple-400 text-lg">4.</span>
                    <p className="text-sm text-gray-300">
                      Failing to reject <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> doesn't mean <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> is true - we might just lack sufficient data
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <span className="text-purple-400 text-lg">5.</span>
                    <p className="text-sm text-gray-300">
                      The significance level (α) is chosen <em>before</em> collecting data - it's our tolerance for Type I error
                    </p>
                  </div>
                </div>
              </div>
            </VisualizationSection>
            
            {/* Common Misconceptions */}
            <VisualizationSection className="bg-gradient-to-br from-red-900/20 to-red-800/20 border border-red-700/30">
              <div className="space-y-4">
                <h3 className="text-base font-bold text-red-300">Common Misconceptions About p-values</h3>
                <div className="space-y-3">
                  <div className="bg-gray-900/50 rounded-lg p-4">
                    <p className="text-sm font-semibold text-red-400 mb-1">❌ Wrong: "The p-value is the probability that <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> is true"</p>
                    <p className="text-xs text-gray-300">✓ Right: The p-value assumes <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> is true and measures the probability of an outcome at least as extreme as the observed one</p>
                  </div>
                  <div className="bg-gray-900/50 rounded-lg p-4">
                    <p className="text-sm font-semibold text-red-400 mb-1">❌ Wrong: "A p-value of 0.04 means there's a 4% chance our results are due to chance"</p>
                    <p className="text-xs text-gray-300">✓ Right: It means if <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> were true, we would see results at least this extreme 4% of the time</p>
                  </div>
                  <div className="bg-gray-900/50 rounded-lg p-4">
                    <p className="text-sm font-semibold text-red-400 mb-1">❌ Wrong: "p {'>'} 0.05 means there's no effect"</p>
                    <p className="text-xs text-gray-300">✓ Right: It means we don't have enough evidence to reject <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> at the 5% level</p>
                  </div>
                  <div className="bg-gray-900/50 rounded-lg p-4">
                    <p className="text-sm font-semibold text-red-400 mb-1">❌ Wrong: "Smaller p-values mean larger effects"</p>
                    <p className="text-xs text-gray-300">✓ Right: p-values measure evidence strength, not effect size. A tiny effect with huge n can give a tiny p-value</p>
                  </div>
                </div>
              </div>
            </VisualizationSection>
          </>
        )}
        
        {/* Reset button */}
        <div className="flex justify-center">
          <Button 
            onClick={reset} 
            variant="outline"
            size="lg"
            className="border-gray-600 hover:border-gray-500"
          >
            <span className="flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Start Over
            </span>
          </Button>
        </div>
      </div>
    </VisualizationContainer>
    </>
  );
}
