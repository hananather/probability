'use client';
import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import jStat from 'jstat';
import { TrendingUp, Activity, TrendingDown, Calculator, BarChart3, BookOpen } from 'lucide-react';
import { Button } from '../../ui/button';
import { Card, CardContent } from '../../ui/card';
import { GraphContainer, VisualizationSection } from '@/components/ui/VisualizationContainer';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { QuizBreak } from '../../mdx/QuizBreak';
import { InterpretationBox } from '../../ui/patterns/InterpretationBox';
import { StepByStepCalculation, CalculationStep, FormulaDisplay } from '../../ui/patterns/StepByStepCalculation';
import { SimpleComparisonTable } from '../../ui/patterns/ComparisonTable';
import { useMathJax } from '../../../hooks/useMathJax';

function SampleSizeChart() {
  const [sampleSize, setSampleSize] = useState(30);
  const [showDistribution, setShowDistribution] = useState(false);
  const sizeComparisonRef = useRef(null);

  useEffect(() => {
    if (!showDistribution || !sizeComparisonRef.current) return;
    const svg = d3.select(sizeComparisonRef.current);
    const width = 700;
    const height = 400;
    const margin = { top: 40, right: 30, bottom: 50, left: 60 };

    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    // Background
    svg.append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', '#0f172a');

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // Generate sampling distribution data
    const xExtent = [-2, 2];
    const xScale = d3.scaleLinear()
      .domain(xExtent)
      .range([0, innerWidth]);

    const yScale = d3.scaleLinear()
      .domain([0, 4.2]) // The highest peak is 10/√(2π) at n = 100.
      .range([innerHeight, 0]);

    // X and Y axes
    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).ticks(8))
      .style('color', '#94a3b8')
      .selectAll('text')
      .attr('fill', '#f3f4f6');

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(5))
      .style('color', '#94a3b8')
      .selectAll('text')
      .attr('fill', '#f3f4f6');

    // Labels
    g.append('text')
      .attr('x', innerWidth / 2)
      .attr('y', -10)
      .attr('text-anchor', 'middle')
      .style('fill', '#60a5fa')
      .style('font-size', '16px')
      .style('font-weight', 'bold')
      .text(`Sampling Distribution (n = ${sampleSize})`);

    g.append('text')
      .attr('x', innerWidth / 2)
      .attr('y', innerHeight + 40)
      .attr('text-anchor', 'middle')
      .style('fill', '#94a3b8')
      .style('font-size', '14px')
      .text('Sample Mean');

    // Generate normal curve based on sample size
    const standardError = 1 / Math.sqrt(sampleSize);
    const points = d3.range(401).map(i => {
      const x = xExtent[0] + i / 100;
      const y = jStat.normal.pdf(x, 0, standardError);
      return { x, y };
    });

    // Draw the curve
    const line = d3.line()
      .x(d => xScale(d.x))
      .y(d => yScale(d.y))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(points)
      .attr('fill', 'none')
      .attr('stroke', '#60a5fa')
      .attr('stroke-width', 3)
      .attr('d', line);

    // Fill under curve
    const area = d3.area()
      .x(d => xScale(d.x))
      .y0(innerHeight)
      .y1(d => yScale(d.y))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(points)
      .attr('fill', 'url(#gradient)')
      .attr('opacity', 0.3)
      .attr('d', area);

    // Gradient definition
    const defs = svg.append('defs');
    const gradient = defs.append('linearGradient')
      .attr('id', 'gradient')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '0%').attr('y2', '100%');
    
    gradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#60a5fa')
      .attr('stop-opacity', 0.8);
    
    gradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#60a5fa')
      .attr('stop-opacity', 0.1);

    // Add standard error annotation
    g.append('text')
      .attr('x', innerWidth - 10)
      .attr('y', 20)
      .attr('text-anchor', 'end')
      .style('fill', '#a78bfa')
      .style('font-size', '14px')
      .text(`SE = ${standardError.toFixed(3)}`);
  }, [showDistribution, sampleSize]);

  return (
    <div className="space-y-4">
      <Button
        onClick={() => setShowDistribution(true)}
        disabled={showDistribution}
        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold h-auto min-h-11 max-w-full whitespace-normal px-3 sm:px-6 py-2"
      >
        <BarChart3 className="w-4 h-4 mr-2" />
        Visualize Sample Size Effect
      </Button>

      {showDistribution && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="clt-size" className="text-neutral-300">Sample Size (n)</label>
            <RangeSlider
              id="clt-size"
              value={sampleSize}
              onChange={setSampleSize}
              min={5}
              max={100}
              step={1}
              className="w-full max-w-sm min-w-0 [&_input]:min-w-0"
            />
          </div>

          <p className="text-sm text-neutral-300">For independent draws from a standard normal population, the mean is exactly normal with standard error 1/√n ≈ {(1 / Math.sqrt(sampleSize)).toFixed(3)}.</p>
          <GraphContainer height="auto" className="bg-gradient-to-br from-neutral-900 to-neutral-800 rounded-lg border border-blue-600/30 p-1 sm:p-4">
            <svg ref={sizeComparisonRef} className="w-full h-auto" role="img" aria-label={`Sampling distribution of the mean for n = ${sampleSize}`} />
          </GraphContainer>
        </div>
      )}
    </div>
  );
}

const CLTPropertiesMerged = () => {
  const contentRef = useMathJax([]);

  // Quiz questions
  const cltQuizQuestions = [
    {
      question: "According to the Central Limit Theorem, what happens to the sampling distribution of the standardized mean as sample size increases?",
      options: [
        "It becomes more skewed",
        "It approaches a normal distribution",
        "It becomes uniform",
        "It remains unchanged"
      ],
      correctIndex: 1,
      explanation: "For independent draws from a common distribution with finite, positive variance, the standardized sample mean approaches a standard normal distribution."
    },
    {
      question: "A professor's exam grades have μ = 56 and σ = 11. For 49 independent grades, what is the standard error of the mean?",
      options: [
        "11",
        "1.57",
        "2.24",
        "0.22"
      ],
      correctIndex: 1,
      explanation: "SE = σ/√n = 11/√49 = 11/7 ≈ 1.57"
    },
    {
      question: "Does n = 30 guarantee an accurate normal approximation?",
      options: [
        "Yes, for every population",
        "Yes, if the variance is finite",
        "No, accuracy depends on the population and the probability of interest",
        "No, n must always be at least 50"
      ],
      correctIndex: 2,
      explanation: "A normal population gives a normal mean at any sample size. Strong skewness or a rare tail event can require much larger samples for an accurate approximation."
    }
  ];

  return (
    <VisualizationSection>
      <div ref={contentRef} className="space-y-8 min-w-0 [overflow-wrap:anywhere]">
        <h2 className="text-3xl font-bold text-blue-400 mb-4">Central Limit Theorem & Sampling Distribution Properties</h2>
        
        {/* Core CLT Concepts */}
        <div className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 rounded-xl p-3 sm:p-8 border border-blue-600/30">
          <div className="flex flex-col sm:flex-row items-start gap-4 mb-6">
            <Calculator className="w-8 h-8 text-blue-400 flex-shrink-0 mt-1" />
            <div>
              <h2 className="text-2xl font-bold text-blue-400 mb-3">Understanding the Central Limit Theorem</h2>
              <p className="text-neutral-300 leading-relaxed">
                Suppose the observations are independent draws from the same distribution with mean μ and
                finite, positive variance σ². For large n, the sample mean is approximately normal with mean μ
                and standard error σ/√n. Accuracy depends on the population and the probability of interest.
              </p>
            </div>
          </div>

          <SampleSizeChart />
        </div>

        {/* Worked Example 1: Professor's Class */}
        <Card className="bg-gradient-to-br from-orange-900/20 to-red-900/20 border-orange-500/30">
          <CardContent className="p-3 sm:p-6">
            <h3 className="text-xl font-bold text-orange-400 mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Worked Example 1: Exam Scores
            </h3>
            <p className="text-neutral-300 mb-4">
              Over 20 years, a professor’s midterm scores have averaged 56 with a standard deviation of 11.
              Model this year’s 49 scores as independent draws from the same distribution.
              Use a normal approximation to estimate the probability that the class average falls below 50.
            </p>
            
            <StepByStepCalculation title="Normal approximation" className="p-2 sm:p-6">
              <CalculationStep title="Step 1: Identify Parameters" className="p-2 sm:p-4">
                <FormulaDisplay formula={String.raw`n=49,\quad\mu=56,\quad\sigma=11`} />
                <p>Treat the historical mean and standard deviation as population parameters.</p>
              </CalculationStep>
              <CalculationStep title="Step 2: Calculate Standard Error" className="p-2 sm:p-4">
                <FormulaDisplay formula={String.raw`\mathrm{SE}=\frac{11}{\sqrt{49}}=\frac{11}{7}\approx1.57`} />
                <p>Keep the exact value 11/7 for the next step.</p>
              </CalculationStep>
              <CalculationStep title="Step 3: Standardize" className="p-2 sm:p-4">
                <FormulaDisplay formula={String.raw`z=\frac{50-56}{11/7}=-\frac{42}{11}\approx-3.82`} />
                <p>The cutoff lies about 3.82 standard errors below the mean.</p>
              </CalculationStep>
              <CalculationStep title="Step 4: Find Probability" className="p-2 sm:p-4">
                <FormulaDisplay formula={String.raw`P(\bar X < 50)\approx\Phi(-42/11)\approx0.0000672`} />
                <p>The standard normal cumulative distribution Φ gives about 0.00672%. The mean and standard deviation alone cannot establish accuracy this far into the tail.</p>
              </CalculationStep>
            </StepByStepCalculation>
          </CardContent>
        </Card>

        {/* Worked Example 2: Blood Pressure Study */}
        <Card className="bg-gradient-to-br from-green-900/20 to-teal-900/20 border-green-500/30">
          <CardContent className="p-3 sm:p-6">
            <h3 className="text-xl font-bold text-green-400 mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Worked Example 2: Blood Pressure Study
            </h3>
            <p className="text-neutral-300 mb-4">
              Suppose systolic blood pressure among women aged 18–24 follows a normal distribution with
              mean 122.6 mmHg and standard deviation 11 mmHg. For 25 independent observations, what is
              the probability that the average exceeds 125 mmHg?
            </p>
            
            <StepByStepCalculation title="Exact normal model" className="p-2 sm:p-6">
              <CalculationStep title="Step 1: Given Information" className="p-2 sm:p-4">
                <FormulaDisplay formula={String.raw`n=25,\quad\mu=122.6,\quad\sigma=11`} />
                <p>A mean of independent normal observations is exactly normal, even for n = 25.</p>
              </CalculationStep>
              <CalculationStep title="Step 2: Standard Error" className="p-2 sm:p-4">
                <FormulaDisplay formula={String.raw`\mathrm{SE}=\frac{11}{\sqrt{25}}=2.2`} />
                <p>The standard error of the sample mean is 2.2 mmHg.</p>
              </CalculationStep>
              <CalculationStep title="Step 3: Z-Score" className="p-2 sm:p-4">
                <FormulaDisplay formula={String.raw`z=\frac{125-122.6}{2.2}=\frac{12}{11}\approx1.09`} />
                <p>The cutoff lies about 1.09 standard errors above the mean.</p>
              </CalculationStep>
              <CalculationStep title="Step 4: Probability" className="p-2 sm:p-4">
                <FormulaDisplay formula={String.raw`P(\bar X > 125)=1-\Phi(12/11)\approx0.13766`} />
                <p>Under this model, about 13.77% of sample means exceed 125 mmHg.</p>
              </CalculationStep>
            </StepByStepCalculation>
          </CardContent>
        </Card>

        {/* Key Properties Grid */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="bg-gradient-to-br from-green-900/20 to-green-800/20 border-green-600/30">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <Activity className="w-6 h-6 text-green-400" />
                <h4 className="text-lg font-bold text-green-400">Shape Normalization</h4>
              </div>
              <p className="text-sm text-neutral-300 mb-4">
                Strong skewness can slow convergence to a normal shape. Check the approximation at the sample size you have.
              </p>
              <div className="p-4 bg-neutral-900 rounded-lg border border-green-600/20">
                <div className="text-xs font-mono text-neutral-400 mb-2">Sample size</div>
                <div className="text-lg font-bold text-white">No universal cutoff</div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-900/20 to-purple-800/20 border-purple-600/30">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <TrendingDown className="w-6 h-6 text-purple-400" />
                <h4 className="text-lg font-bold text-purple-400">Variance Reduction</h4>
              </div>
              <p className="text-sm text-neutral-300 mb-4">
                The spread decreases with the square root of sample size. Larger samples 
                give more precise estimates.
              </p>
              <div className="p-4 bg-neutral-900 rounded-lg border border-purple-600/20">
                <div className="text-xs font-mono text-neutral-400 mb-2">Standard Error:</div>
                <div className="text-lg font-bold text-white">
                  <span dangerouslySetInnerHTML={{ __html: `\\(\\text{SE} = \\sigma/\\sqrt{n}\\)` }} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-900/20 to-blue-800/20 border-blue-600/30">
            <CardContent className="p-3 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp className="w-6 h-6 text-blue-400" />
                <h4 className="text-lg font-bold text-blue-400">√n Relationship</h4>
              </div>
              <p className="text-sm text-neutral-300 mb-4">
                To cut the standard error in half, you need 4× the sample size. 
                This is the law of diminishing returns.
              </p>
              <div className="p-4 bg-neutral-900 rounded-lg border border-blue-600/20">
                <div className="text-xs font-mono text-neutral-400 mb-2">Example:</div>
                <div className="text-lg font-bold text-white">n: 25→100, SE: ÷2</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quiz Section */}
        <QuizBreak
          questions={cltQuizQuestions}
        />

        {/* Interpretation Box */}
        <InterpretationBox title="Is n = 30 enough?">
          <p>For independent normal observations the sample mean is exactly normal for every n.</p>
          <p>For a skewed population, 30 observations may give a useful approximation near the centre while leaving large errors in the tails.</p>
          <p>At n = 30, the standard error is σ/√30, about 18% of the population standard deviation.</p>
          <p>This reduction in spread holds even when the shape is far from normal.</p>
        </InterpretationBox>

        {/* Comparison Table */}
        <SimpleComparisonTable
          title="CLT Requirements vs Reality"
          headers={{ left: 'Theory', right: 'Practice' }}
          showAspectColumn
          data={[
            { aspect: 'Sample Size', left: 'n → ∞', right: 'Check accuracy for the probability of interest.' },
            { aspect: 'Independence', left: 'Independent observations', right: 'Check for clustering or repeated measurements.' },
            { aspect: 'Finite Variance', left: '0 &lt; σ² &lt; ∞', right: 'Consider whether extreme values dominate the mean.' },
            { aspect: 'Distribution Shape', left: 'One common distribution', right: 'Strong skewness may require a larger sample.' }
          ]}
          className="mt-6"
        />

        {/* Mathematical Foundation */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-neutral-800 border-blue-600/30">
            <CardContent className="p-3 sm:p-6">
              <h3 className="text-xl font-semibold text-teal-400 mb-4">Formal Statement</h3>
              <div className="space-y-4">
                <div className="overflow-x-auto p-3 bg-neutral-900 rounded-lg font-mono text-sm border border-blue-600/20">
                  <p className="mb-2">If <span dangerouslySetInnerHTML={{ __html: `\\(X_1, X_2, ..., X_n\\)` }} /> are i.i.d. with:</p>
                  <p className="ml-4 text-neutral-300">• <span dangerouslySetInnerHTML={{ __html: `\\(E[X_i] = \\mu\\)` }} /></p>
                  <p className="ml-4 text-neutral-300">• <span dangerouslySetInnerHTML={{ __html: `\\(0 < \\text{Var}(X_i) = \\sigma^2 < \\infty\\)` }} /></p>
                  <p className="mt-3">Then as <span dangerouslySetInnerHTML={{ __html: `\\(n \\to \\infty\\)` }} />:</p>
                  <p className="ml-4 text-green-400 font-semibold text-base">
                    <span dangerouslySetInnerHTML={{ __html: `\\(\\sqrt{n}(\\bar{X}_n - \\mu)/\\sigma \\xrightarrow{d} N(0, 1)\\)` }} />
                  </p>
                </div>
                <p className="text-neutral-400 text-sm">
                  The arrow denotes convergence in distribution of the standardized sample mean.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-neutral-800 border-blue-600/30">
            <CardContent className="p-3 sm:p-6">
              <h3 className="text-xl font-semibold text-teal-400 mb-4">Key Formulas</h3>
              <div className="space-y-3">
                <div className="p-3 bg-neutral-900 rounded-lg border border-blue-600/20">
                  <div className="text-neutral-400 text-sm mb-1">Mean of sampling distribution:</div>
                  <div className="overflow-x-auto font-mono text-white text-lg">
                    <span dangerouslySetInnerHTML={{ __html: `\\(\\mu_{\\bar{x}} = \\mu\\)` }} />
                  </div>
                </div>
                <div className="p-3 bg-neutral-900 rounded-lg border border-blue-600/20">
                  <div className="text-neutral-400 text-sm mb-1">Standard error of the mean:</div>
                  <div className="overflow-x-auto font-mono text-white text-lg">
                    <span dangerouslySetInnerHTML={{ __html: `\\(\\sigma_{\\bar{x}} = \\sigma/\\sqrt{n}\\)` }} />
                  </div>
                </div>
                <div className="p-3 bg-neutral-900 rounded-lg border border-blue-600/20">
                  <div className="text-neutral-400 text-sm mb-1">Large-sample approximation:</div>
                  <div className="overflow-x-auto font-mono text-white text-lg">
                    <span dangerouslySetInnerHTML={{ __html: `\\(\\bar{X} \\approx N(\\mu, \\sigma^2/n)\\)` }} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Key Conditions */}
        <Card className="bg-gradient-to-r from-teal-900/20 to-cyan-900/20 border-teal-600/30">
          <CardContent className="p-3 sm:p-6">
            <h3 className="text-xl font-semibold text-teal-400 mb-4">When Does the CLT Apply?</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-green-400 font-semibold mb-2">✓ CLT Works When:</h4>
                <ul className="space-y-2 text-sm text-neutral-300">
                  <li>• Observations come from a common distribution</li>
                  <li>• The sample size supports the desired accuracy</li>
                  <li>• The population variance is finite and positive</li>
                  <li>• Observations are independent</li>
                </ul>
              </div>
              <div>
                <h4 className="text-red-400 font-semibold mb-2">✗ Check the approximation when you have</h4>
                <ul className="space-y-2 text-sm text-neutral-300">
                  <li>• A small sample from a skewed distribution</li>
                  <li>• Infinite variance, as in a Cauchy distribution</li>
                  <li>• Dependence between observations</li>
                  <li>• A sample that misses part of the population</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Applications */}
        <Card className="bg-gradient-to-r from-indigo-900/20 to-purple-900/20 border-indigo-600/30">
          <CardContent className="p-3 sm:p-6">
            <h3 className="text-xl font-semibold text-indigo-400 mb-4">Real-World Applications</h3>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-neutral-800/50 p-4 rounded-lg border border-indigo-600/20">
                <h4 className="text-indigo-300 font-semibold mb-2">Quality Control</h4>
                <p className="text-sm text-neutral-400">
                  Monitor manufacturing processes by sampling product measurements
                </p>
              </div>
              <div className="bg-neutral-800/50 p-4 rounded-lg border border-indigo-600/20">
                <h4 className="text-indigo-300 font-semibold mb-2">Medical Research</h4>
                <p className="text-sm text-neutral-400">
                  Estimate population health parameters from sample studies
                </p>
              </div>
              <div className="bg-neutral-800/50 p-4 rounded-lg border border-indigo-600/20">
                <h4 className="text-indigo-300 font-semibold mb-2">Financial Analysis</h4>
                <p className="text-sm text-neutral-400">
                  Assess portfolio risk using sampling distributions of returns
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </VisualizationSection>
  );
};

export default CLTPropertiesMerged;
