'use client';

import { memo } from 'react';
import { VisualizationContainer, VisualizationSection, GraphContainer, ControlGroup } from '@/components/ui/VisualizationContainer';
import { formatNumber, cn, typography } from '@/lib/design-system';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { useSamplingExperiment } from '@/components/shared/useSamplingExperiment';

function CLTSimulation({ onSampleCountChange }) {
  const {
    id, svgRef, alpha, beta, n, draws, showNorm, isAnimating, counts, theoreticalMean, theoreticalSEM,
    sampleMean, sampleSD, setAlpha, setBeta, setN, setDraws, setShowNorm, dropSamples, handleReset, showBatchNote,
  } = useSamplingExperiment(onSampleCountChange);

  return (
    <VisualizationContainer title="Central Limit Theorem Demonstration" className="p-2">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left side - Controls and Stats */}
        <div className="contents lg:block lg:w-1/3 lg:space-y-3">
          <VisualizationSection className="p-3">
            <p className={cn(typography.description, "text-sm leading-relaxed")}>
              Draw independent samples from a Beta distribution. Each sample contributes one mean to the histogram.
            </p>
            <div className="mt-2 p-2 bg-neutral-800 rounded text-xs text-neutral-300">
              The dashed curve is a normal distribution with mean μ and standard deviation σ/√n. Compare it with the bars.
            </div>
          </VisualizationSection>

          <VisualizationSection className="p-3">
            <ControlGroup>
              <div className="space-y-3">
                {/* Beta parameters */}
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
                
                <div>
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
                
                <div>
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
                
                {showBatchNote && <p className="text-xs text-neutral-300">One sample per batch is animated. All {draws} means are counted.</p>}
                <label className="flex items-center gap-2 text-sm">
                  <input 
                    type="checkbox" 
                    checked={showNorm} 
                    onChange={e => setShowNorm(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-neutral-300">Show normal distribution overlay</span>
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
                    {isAnimating ? "Sampling..." : "Drop Samples"}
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

          {/* Statistics Display */}
          <VisualizationSection className="order-last p-3 lg:order-none">
            <h4 className="text-base font-bold text-white mb-3">Distribution Statistics</h4>
            
            <div className="space-y-3">
              {/* Theoretical stats */}
              <div className="bg-neutral-800 rounded-lg p-3 border border-green-600/50">
                <h5 className="text-sm font-semibold text-green-400 mb-2">Theoretical (Beta)</h5>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-300">Mean (μ):</span>
                    <span className="font-mono font-bold text-white">{formatNumber(theoreticalMean, 3)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-300">Std Error (σ/√n):</span>
                    <span className="font-mono font-bold text-white">{formatNumber(theoreticalSEM, 3)}</span>
                  </div>
                </div>
              </div>

              {/* Sample stats */}
              {counts.length > 0 && (
                <div className="bg-neutral-800 rounded-lg p-3 border border-red-600/50">
                  <h5 className="text-sm font-semibold text-red-400 mb-2">Sampling Distribution</h5>
                  <div className="space-y-2 text-sm">
                    <div className="text-xs text-neutral-400 mb-2" role="status">
                      {n} observation{n === 1 ? '' : 's'} per sample.<br/>
                      {counts.length} sample mean{counts.length !== 1 ? 's' : ''} collected.
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-300">Mean of Means:</span>
                      <span className="font-mono font-bold text-white">{formatNumber(sampleMean, 3)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-300">Std Dev of Means:</span>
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
    </VisualizationContainer>
  );
}

export default memo(CLTSimulation);
