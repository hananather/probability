'use client';

import { memo } from 'react';
import { VisualizationContainer, VisualizationSection, GraphContainer, ControlGroup } from '@/components/ui/VisualizationContainer';
import { formatNumber, cn } from '@/lib/design-system';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { useSamplingExperiment } from '@/components/shared/useSamplingExperiment';

function WhatAreSamplingDistributionsTheoryFirst() {
  const {
    id, svgRef, alpha, beta, n, draws, showNorm, isAnimating, counts, theoreticalMean, theoreticalSEM,
    sampleMean, sampleSD, setAlpha, setBeta, setN, setDraws, setShowNorm, dropSamples, handleReset, showBatchNote,
  } = useSamplingExperiment();

  return (
    <VisualizationContainer title="What is a Sampling Distribution?" className="p-4">
      {/* Theory Section */}
      <VisualizationSection className="mb-6 p-6 bg-neutral-900">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Core Definition */}
          <div className="lg:col-span-2 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-white mb-3">Definition & Foundation</h3>
              <div className="space-y-3 text-sm text-neutral-300">
                <p className="leading-relaxed">
                  A <span className="text-yellow-400 font-semibold">sampling distribution</span> is the probability distribution of a statistic, such as the mean, over repeated samples of the same size drawn in the same way.
                </p>
                <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
                  <p className="font-semibold text-white mb-2">The Key Insight:</p>
                  <p>When we repeatedly sample from a population and calculate the mean of each sample, 
                  these sample means form their own distribution — the <span className="italic">sampling distribution of the mean</span>.</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-2">Why Do We Need Sampling Distributions?</h4>
              <ul className="space-y-2 text-sm text-neutral-300">
                <li className="flex items-start">
                  <span className="text-green-400 mr-2">1.</span>
                  <span><strong>Inference:</strong> They allow us to make probabilistic statements about population parameters based on sample statistics.</span>
                </li>
                <li className="flex items-start">
                  <span className="text-green-400 mr-2">2.</span>
                  <span><strong>Uncertainty Quantification:</strong> They help us understand the variability in our estimates.</span>
                </li>
                <li className="flex items-start">
                  <span className="text-green-400 mr-2">3.</span>
                  <span><strong>Hypothesis Testing:</strong> They form the foundation for statistical tests and confidence intervals.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Mathematical Properties */}
          <div className="bg-neutral-800 p-4 rounded-lg border border-neutral-700">
            <h4 className="font-semibold text-white mb-3">Mathematical Properties</h4>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-neutral-400 mb-1">Mean of Sampling Distribution:</p>
                <div className="bg-neutral-900 p-2 rounded text-center">
                  <span className="font-mono text-white">μ<sub>x̄</sub> = μ</span>
                </div>
                <p className="text-xs text-neutral-500 mt-1">Same as population mean</p>
              </div>
              
              <div>
                <p className="text-neutral-400 mb-1">Standard Error (SE):</p>
                <div className="bg-neutral-900 p-2 rounded text-center">
                  <span className="font-mono text-white">σ<sub>x̄</sub> = σ/√n</span>
                </div>
                <p className="text-xs text-neutral-500 mt-1">Decreases with sample size</p>
              </div>
              
              <div>
                <p className="text-neutral-400 mb-1">Shape:</p>
                <div className="bg-neutral-900 p-2 rounded text-xs">
                  <p className="text-white">• Normal if population is normal</p>
                  <p className="text-white">• Approximately normal for large n (CLT)</p>
                  <p className="text-white">• Approaches normality as n → ∞</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Process Explanation */}
        <div className="mt-6 bg-neutral-800 p-4 rounded-lg border border-neutral-700">
          <h4 className="font-semibold text-white mb-3">The Sampling Process</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="bg-blue-900/30 border border-blue-600/50 rounded-lg p-3 mb-2">
                <span className="text-2xl"></span>
              </div>
              <p className="font-semibold text-blue-400">Population</p>
              <p className="text-xs text-neutral-400">Parameters: μ, σ</p>
            </div>
            <div className="text-center">
              <div className="bg-green-900/30 border border-green-600/50 rounded-lg p-3 mb-2">
                <span className="text-2xl">🎲</span>
              </div>
              <p className="font-semibold text-green-400">Draw Sample</p>
              <p className="text-xs text-neutral-400">Size n</p>
            </div>
            <div className="text-center">
              <div className="bg-yellow-900/30 border border-yellow-600/50 rounded-lg p-3 mb-2">
                <span className="text-2xl">🧮</span>
              </div>
              <p className="font-semibold text-yellow-400">Calculate x̄</p>
              <p className="text-xs text-neutral-400">Sample mean</p>
            </div>
            <div className="text-center">
              <div className="bg-purple-900/30 border border-purple-600/50 rounded-lg p-3 mb-2">
                <span className="text-2xl"></span>
              </div>
              <p className="font-semibold text-purple-400">Repeat</p>
              <p className="text-xs text-neutral-400">Many times</p>
            </div>
          </div>
          <p className="text-xs text-neutral-400 text-center mt-3">
            The distribution of all these sample means is the sampling distribution
          </p>
        </div>
      </VisualizationSection>

      {/* Interactive Visualization */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left side - Controls */}
        <div className="contents lg:block lg:w-1/3 lg:space-y-3">
          <VisualizationSection className="p-3">
            <h4 className="text-base font-bold text-white mb-3">Interactive Demonstration</h4>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Explore how sample means form a distribution. Watch as individual samples 
              are drawn from the population (Beta distribution) and their means accumulate 
              to form the sampling distribution.
            </p>
          </VisualizationSection>

          <VisualizationSection className="p-3">
            <ControlGroup>
              <div className="space-y-3">
                {/* Population parameters */}
                <div className="pb-2 border-b border-neutral-700">
                  <p className="text-xs text-neutral-400 uppercase tracking-wide mb-2">Population Parameters</p>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor={id + "-alpha"} className="text-sm text-neutral-300">Alpha (α)</label>
                      <span className="text-sm font-mono text-green-400">{alpha.toFixed(1)}</span>
                    </div>
                    <RangeSlider
                      id={id + "-alpha"}
                      value={alpha}
                      onChange={setAlpha}
                      min={0.5}
                      max={10}
                      step={0.5}
                      showValue={false}
                      className="accent-green-500"
                    />
                  </div>
                  
                  <div className="mt-2">
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor={id + "-beta"} className="text-sm text-neutral-300">Beta (β)</label>
                      <span className="text-sm font-mono text-red-400">{beta.toFixed(1)}</span>
                    </div>
                    <RangeSlider
                      id={id + "-beta"}
                      value={beta}
                      onChange={setBeta}
                      min={0.5}
                      max={10}
                      step={0.5}
                      showValue={false}
                      className="accent-red-500"
                    />
                  </div>
                </div>
                
                {/* Sampling parameters */}
                <div className="pb-2">
                  <p className="text-xs text-neutral-400 uppercase tracking-wide mb-2">Sampling Parameters</p>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor={id + "-n"} className="text-sm text-neutral-300">Sample Size (n)</label>
                      <span className="text-sm font-mono text-yellow-400">{n}</span>
                    </div>
                    <RangeSlider
                      id={id + "-n"}
                      value={n}
                      onChange={setN}
                      min={1}
                      max={50}
                      step={1}
                      showValue={false}
                      className="accent-yellow-500"
                    />
                  </div>
                  
                  <div className="mt-2">
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor={id + "-draws"} className="text-sm text-neutral-300">Number of Samples</label>
                      <span className="text-sm font-mono text-purple-400">{draws}</span>
                    </div>
                    <RangeSlider
                      id={id + "-draws"}
                      disabled={isAnimating}
                      value={draws}
                      onChange={setDraws}
                      min={1}
                      max={100}
                      step={1}
                      showValue={false}
                      className="accent-purple-500"
                    />
                  </div>
                </div>
                
                {showBatchNote && <p className="text-xs text-neutral-300">One sample per batch is animated. All {draws} means are counted.</p>}
                <label className="flex items-center gap-2 text-sm">
                  <input 
                    type="checkbox" 
                    checked={showNorm} 
                    onChange={e => setShowNorm(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-neutral-300">Show theoretical normal curve</span>
                </label>
                
                <div className="flex gap-2 pt-2">
                  <button
                    className={cn(
                      "flex-1 px-3 py-2 rounded text-sm font-medium transition-colors",
                      isAnimating 
                        ? "bg-neutral-600 text-neutral-400 cursor-not-allowed" 
                        : "bg-green-600 hover:bg-green-700 text-white"
                    )}
                    onClick={dropSamples}
                    disabled={isAnimating}
                  >
                    {isAnimating ? "Sampling..." : "Start Sampling"}
                  </button>
                  <button
                    className={cn(
                      "px-3 py-2 rounded text-sm font-medium transition-colors",
                      "bg-neutral-700 hover:bg-neutral-600 text-white"
                    )}
                    onClick={handleReset}
                  >
                    Reset
                  </button>
                </div>
              </div>
            </ControlGroup>
          </VisualizationSection>

          {/* Real-time Statistics */}
          <VisualizationSection className="order-last p-3 lg:order-none">
            <h4 className="text-base font-bold text-white mb-3">Real-time Statistics</h4>
            
            <div className="space-y-3">
              {/* Population stats */}
              <div className="bg-neutral-800 rounded-lg p-3 border border-blue-600/50">
                <h5 className="text-sm font-semibold text-blue-400 mb-2">Population (Beta)</h5>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-300">Mean (μ):</span>
                    <span className="font-mono font-bold text-white">{formatNumber(theoreticalMean, 3)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-300">Standard Error (σ/√n):</span>
                    <span className="font-mono font-bold text-white">{formatNumber(theoreticalSEM, 3)}</span>
                  </div>
                </div>
              </div>

              {/* Sampling distribution stats */}
              {counts.length > 0 && (
                <div className="bg-neutral-800 rounded-lg p-3 border border-green-600/50">
                  <h5 className="text-sm font-semibold text-green-400 mb-2">Sampling Distribution</h5>
                  <div className="space-y-2 text-sm">
                    <div className="text-xs text-neutral-400 mb-2">
                      Based on {counts.length} sample{counts.length !== 1 ? 's' : ''}, 
                      each with n={n} observations
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-300">Mean of x̄'s:</span>
                      <span className="font-mono font-bold text-white">{formatNumber(sampleMean, 3)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-300">SD of x̄'s:</span>
                      <span className="font-mono font-bold text-white">{sampleSD === undefined ? '—' : formatNumber(sampleSD, 3)}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-lg bg-neutral-800 p-3 text-sm text-neutral-300">
                <h4 className="mb-2 font-semibold text-purple-400">What to compare</h4>
                <p>{n === 1
                  ? 'With n = 1, each mean is a single observation. The sampling distribution is the original Beta distribution.'
                  : 'Increasing n reduces the standard error. For large n, the sample means are approximately normal. More skewed populations can require larger samples.'}</p>
                <p className="mt-2">Keep n fixed and draw more samples to see the same sampling distribution in greater detail.</p>
              </div>
            </div>
          </VisualizationSection>
        </div>

        {/* Right side - Visualization */}
        <div className="lg:w-2/3">
          <GraphContainer height="clamp(440px, 92vw, 700px)" className="!p-1 sm:!p-3">
            <svg ref={svgRef} className="h-full w-full" role="img" aria-label={`Beta population and histogram of ${counts.length} sample mean${counts.length === 1 ? "" : "s"}, each based on ${n} observation${n === 1 ? "" : "s"}`} />
          </GraphContainer>
        </div>
      </div>

      {/* Educational Summary */}
      <VisualizationSection className="mt-6 p-6 bg-neutral-900">
        <h3 className="text-lg font-bold text-white mb-4">Understanding the Connection</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-semibold text-green-400 mb-2">What You're Seeing</h4>
            <ul className="space-y-2 text-sm text-neutral-300">
              <li>• <strong>Top curve:</strong> The original population distribution (Beta)</li>
              <li>• <strong>Animation:</strong> Individual samples being drawn and averaged</li>
              <li>• <strong>Bottom histogram:</strong> The emerging sampling distribution</li>
              <li>• <strong>Dashed curve:</strong> Normal approximation for comparison</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-blue-400 mb-2">Real-World Applications</h4>
            <ul className="space-y-2 text-sm text-neutral-300">
              <li>• <strong>Quality Control:</strong> Monitoring manufacturing processes</li>
              <li>• <strong>Opinion Polls:</strong> Estimating population preferences from samples</li>
              <li>• <strong>Medical Studies:</strong> Inferring treatment effects from clinical trials</li>
              <li>• <strong>A/B Testing:</strong> Comparing conversion rates between variants</li>
            </ul>
          </div>
        </div>
        
        <div className="mt-6 p-4 bg-neutral-800 rounded-lg border border-yellow-600/50">
          <p className="text-sm text-white">
            <span className="font-semibold text-yellow-400">Remember:</span> The sampling distribution is not about individual data points, 
            but about the behavior of statistics (like the mean) across many samples. This concept forms the foundation 
            for confidence intervals, hypothesis testing, and all of inferential statistics.
          </p>
        </div>
      </VisualizationSection>
    </VisualizationContainer>
  );
}

export default memo(WhatAreSamplingDistributionsTheoryFirst);
