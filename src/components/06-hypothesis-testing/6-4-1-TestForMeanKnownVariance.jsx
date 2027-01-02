'use client';

import React, { useState, useRef, useMemo } from 'react';
import { useMathJax } from '@/hooks/useMathJax';
import { meanTest } from '@/lib/statistics/knownVariance';
import { VisualizationContainer, VisualizationSection } from '../ui/VisualizationContainer';
import BackToHub from '../ui/BackToHub';
import { Target } from 'lucide-react';
import { SemanticGradientCard, SemanticGradientGrid } from '../ui/patterns/SemanticGradientCard';
import { InterpretationBox } from '../ui/patterns/InterpretationBox';
import NormalTails from './NormalTails';
import styles from '../shared/LessonPlot.module.css';

// Sample data from manufacturing process
const SAMPLE_DATA = [
  42.5, 39.8, 40.3, 43.1, 39.6, 41.0,
  39.9, 42.1, 40.7, 41.6, 42.1, 40.8
];

// Hypothesis Display Component
const HypothesisDisplay = React.memo(function HypothesisDisplay({ hypothesisType }) {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, [hypothesisType]);
  
  const getAlternative = () => {
    switch(hypothesisType) {
      case 'left': return '<';
      case 'right': return '>';
      default: return '\\neq';
    }
  };
  
  return (
    <div ref={contentRef} className="bg-neutral-800 rounded-lg p-4 max-w-3xl mx-auto">
      <div className="text-sm text-neutral-300 space-y-2">
        <p>
          <strong className="text-white"><span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} />:</strong>{' '}
          <span dangerouslySetInnerHTML={{ __html: `\\(\\mu = 40\\)` }} /> kg/cm² (process meets specifications)
        </p>
        <p>
          <strong className="text-white"><span dangerouslySetInnerHTML={{ __html: `\\(H_1\\)` }} />:</strong>{' '}
          <span dangerouslySetInnerHTML={{ __html: `\\(\\mu ${getAlternative()} 40\\)` }} /> kg/cm²{' '}
          {hypothesisType === 'right' ? '(process improved)' : hypothesisType === 'left' ? '(process degraded)' : '(process changed)'}
        </p>
        <p>
          <strong className="text-white">Known:</strong>{' '}
          <span dangerouslySetInnerHTML={{ __html: `\\(\\sigma = 1.2\\)` }} /> kg/cm²,{' '}
          <span dangerouslySetInnerHTML={{ __html: `\\(n = 12\\)` }} /> components
        </p>
        <p>
          <strong className="text-white">Question:</strong> Has the manufacturing process mean strength changed?
        </p>
      </div>
    </div>
  );
});

// Mathematical Framework Component
const MathematicalFramework = React.memo(function MathematicalFramework() {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, []);
  
  return (
    <VisualizationSection className="bg-neutral-800/30 rounded-lg p-6">
      <h3 className="text-xl font-bold text-teal-400 mb-6">Mathematical Framework</h3>
      
      {/* Why We Standardize - Conceptual Foundation */}
      <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 rounded-lg p-5 mb-6 border border-indigo-500/20">
        <h4 className="font-bold text-indigo-300 mb-3">Why Do We Standardize? The Key Insight</h4>
        <div className="text-sm text-neutral-300 space-y-3">
          <p className="leading-relaxed">
            <span className="font-semibold text-indigo-300">The Problem:</span> Sample means vary from sample to sample, 
            even when the null hypothesis is true. But how much variation is "normal" vs "surprising"? This depends on 
            both the population standard deviation (σ) and sample size (n).
          </p>
          
          <p className="leading-relaxed">
            <span className="font-semibold text-indigo-300">The Solution:</span> Standardization converts our sample mean 
            to a Z-score - measuring <em>"how many standard errors away from the hypothesized mean"</em>. This transforms 
            our problem from any scale (kg, cm, $) to a universal scale where we know the probabilities.
          </p>
          
          <div className="bg-indigo-900/30 rounded p-3">
            <p className="text-xs leading-relaxed">
              <span className="font-semibold">Analogy:</span> It's like converting temperatures from Celsius to a 
              "standard deviation scale" - instead of asking "is 25°C hot?", we ask "is this temperature 2 standard 
              deviations above normal?" The second question has the same answer everywhere!
            </p>
          </div>
        </div>
      </div>
      
      <div ref={contentRef} className="grid md:grid-cols-2 gap-6">
        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Test Statistic</h4>
          <div className="text-sm text-neutral-300">
            <p className="mb-2">When <span dangerouslySetInnerHTML={{ __html: `\\(\\sigma\\)` }} /> is known:</p>
            <div className="text-center text-teal-400 my-3">
              <span dangerouslySetInnerHTML={{ __html: `\\[Z = \\frac{\\bar{X} - \\mu_0}{\\sigma/\\sqrt{n}} \\sim N(0, 1)\\]` }} />
            </div>
            
            <div className="mt-3 text-xs space-y-1">
              <p><span className="text-teal-300">• Numerator:</span> How far our sample mean is from the hypothesized value</p>
              <p><span className="text-teal-300">• Denominator:</span> Standard error = <span dangerouslySetInnerHTML={{ __html: `\\(\\sigma/\\sqrt{n}\\)` }} /></p>
              <p className="pl-4 text-neutral-400">→ Measures typical variation in sample means</p>
              <p className="pl-4 text-neutral-400">→ Gets smaller as n increases (more precision)</p>
            </div>
            
            <p className="mt-3">Under <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} />, Z follows standard normal</p>
          </div>
        </div>

        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Critical Values</h4>
          <div className="text-sm text-neutral-300">
            <table className="w-full mt-2">
              <thead>
                <tr className="border-b border-neutral-700">
                  <th className="text-left py-1 text-xs"><span dangerouslySetInnerHTML={{ __html: `\\(\\alpha\\)` }} /></th>
                  <th className="text-center py-1 text-xs">One-tailed</th>
                  <th className="text-center py-1 text-xs">Two-tailed</th>
                </tr>
              </thead>
              <tbody className="font-mono text-blue-400">
                <tr>
                  <td className="py-1">0.001</td>
                  <td className="text-center">3.090</td>
                  <td className="text-center">3.291</td>
                </tr>
                <tr>
                  <td className="py-1">0.01</td>
                  <td className="text-center">2.326</td>
                  <td className="text-center">2.576</td>
                </tr>
                <tr>
                  <td className="py-1">0.05</td>
                  <td className="text-center">1.645</td>
                  <td className="text-center">1.960</td>
                </tr>
                <tr>
                  <td className="py-1">0.10</td>
                  <td className="text-center">1.282</td>
                  <td className="text-center">1.645</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Decision Rules</h4>
          <div className="text-sm text-neutral-300">
            <p className="mb-2">Alternative hypothesis determines rejection region:</p>
            <ul className="space-y-1 mt-2">
              <li>• <span dangerouslySetInnerHTML={{ __html: `\\(H_1: \\mu > \\mu_0\\)` }} />: Reject if <span dangerouslySetInnerHTML={{ __html: `\\(Z > z_\\alpha\\)` }} /></li>
              <li>• <span dangerouslySetInnerHTML={{ __html: `\\(H_1: \\mu < \\mu_0\\)` }} />: Reject if <span dangerouslySetInnerHTML={{ __html: `\\(Z < -z_\\alpha\\)` }} /></li>
              <li>• <span dangerouslySetInnerHTML={{ __html: `\\(H_1: \\mu \\neq \\mu_0\\)` }} />: Reject if <span dangerouslySetInnerHTML={{ __html: `\\(|Z| > z_{\\alpha/2}\\)` }} /></li>
            </ul>
          </div>
        </div>

        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Confidence Interval</h4>
          <div className="text-sm text-neutral-300">
            <p className="mb-2">For two-sided test at level <span dangerouslySetInnerHTML={{ __html: `\\(\\alpha\\)` }} />:</p>
            <div className="text-center text-green-400 my-3">
              <span dangerouslySetInnerHTML={{ __html: `\\[\\bar{X} \\pm z_{\\alpha/2} \\cdot \\frac{\\sigma}{\\sqrt{n}}\\]` }} />
            </div>
            <p className="mt-2 text-yellow-400">Reject <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> if <span dangerouslySetInnerHTML={{ __html: `\\(\\mu_0\\)` }} /> not in CI</p>
          </div>
        </div>
      </div>
    </VisualizationSection>
  );
});

// Worked Example Component
const WorkedExample = React.memo(function WorkedExample({ 
  sampleData, 
  mu0, 
  sigma, 
  alpha, 
  hypothesisType,
  test
}) {
  const contentRef = useRef(null);
  
  const { n, sampleMean, se, zStat, criticalValue, pValue, rejectH0 } = test;

  useMathJax(contentRef, [sampleData, mu0, sigma, alpha, hypothesisType]);
  
  return (
    <VisualizationSection className="bg-gradient-to-br from-neutral-800/50 to-neutral-900/50 rounded-lg p-6 border border-neutral-700/50">
      <h3 className="text-xl font-bold text-purple-400 mb-6">
        Step-by-Step Hypothesis Test
      </h3>
      
      <div ref={contentRef} className="space-y-6">
        {/* Step 1: Sample Statistics */}
        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Step 1: Calculate Sample Statistics</h4>
          <div className="text-sm text-neutral-300 space-y-2">
            <p>Sample data (n = {n} components):</p>
            <div className="font-mono text-xs bg-neutral-800 p-2 rounded overflow-x-auto">
              {sampleData.map((x, i) => x.toFixed(1)).join(', ')}
            </div>
            <div className="mt-3">
              <p>Sample mean:</p>
              <span dangerouslySetInnerHTML={{ 
                __html: `\\[\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{n} x_i = \\frac{${(sampleData.reduce((sum, x) => sum + x, 0)).toFixed(1)}}{${n}} = ${sampleMean.toFixed(3)}\\]` 
              }} />
            </div>
          </div>
        </div>

        {/* Step 2: Standard Error */}
        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Step 2: Calculate Standard Error</h4>
          <div className="text-sm text-neutral-300 space-y-2">
            <div className="text-center my-3">
              <span dangerouslySetInnerHTML={{ 
                __html: `\\[SE = \\frac{\\sigma}{\\sqrt{n}} = \\frac{${sigma}}{\\sqrt{${n}}} \\approx ${se.toFixed(4)}\\]`
              }} />
            </div>
          </div>
        </div>

        {/* Step 3: Test Statistic */}
        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Step 3: Calculate Test Statistic</h4>
          <div className="text-sm text-neutral-300 space-y-2">
            <div className="my-3">
              <span dangerouslySetInnerHTML={{ 
                __html: `\\[z_{\\rm obs} = \\frac{\\bar{x} - \\mu_0}{SE} = \\frac{${sampleMean.toFixed(3)} - ${mu0}}{${sigma}/\\sqrt{${n}}} \\approx ${zStat.toFixed(3)}\\]`
              }} />
            </div>
          </div>
        </div>

        {/* Step 4: Critical Value Method */}
        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Step 4: Critical Value Method</h4>
          <div className="text-sm text-neutral-300 space-y-2">
            <p>For <span dangerouslySetInnerHTML={{ __html: `\\(\\alpha = ${alpha}\\)` }} /> 
               {hypothesisType === 'two' ? ' (two-tailed)' : ' (one-tailed)'}:</p>
            <p className="mt-2">Positive critical magnitude: <span dangerouslySetInnerHTML={{
              __html: `\\(z_{${hypothesisType === 'two' ? '\\alpha/2' : '\\alpha'}} = ${criticalValue.toFixed(3)}\\)` 
            }} /></p>
            <p className="mt-2">
              Decision rule: Reject <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} /> if{' '}
              {hypothesisType === 'two' && <span dangerouslySetInnerHTML={{ __html: `\\(|Z| > ${criticalValue.toFixed(3)}\\)` }} />}
              {hypothesisType === 'right' && <span dangerouslySetInnerHTML={{ __html: `\\(Z > ${criticalValue.toFixed(3)}\\)` }} />}
              {hypothesisType === 'left' && <span dangerouslySetInnerHTML={{ __html: `\\(Z < ${(-criticalValue).toFixed(3)}\\)` }} />}
            </p>
            <p className="mt-2">
              Since{' '}
              {hypothesisType === 'two' && <span dangerouslySetInnerHTML={{ __html: `\\(|${zStat.toFixed(3)}| = ${Math.abs(zStat).toFixed(3)}\\)` }} />}
              {hypothesisType !== 'two' && <span dangerouslySetInnerHTML={{ __html: `\\(Z = ${zStat.toFixed(3)}\\)` }} />}
              {' '}
              {(hypothesisType === 'left' ? !rejectH0 : rejectH0) ? '>' : '<'}
              {' '}
              {hypothesisType === 'left' ? (-criticalValue).toFixed(3) : criticalValue.toFixed(3)},
              we <span className={rejectH0 ? 'text-red-400 font-bold' : 'text-green-400 font-bold'}>
                {rejectH0 ? 'reject' : 'fail to reject'}
              </span> <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} />
            </p>
          </div>
        </div>

        {/* Step 5: P-Value Method */}
        <div className="bg-neutral-900/50 rounded-lg p-4">
          <h4 className="font-bold text-white mb-3">Step 5: P-Value Method</h4>
          <div className="text-sm text-neutral-300 space-y-2">
            <p>Use the observed z before rounding.</p>
            {hypothesisType === 'two' && (
              <p className="mt-2 overflow-x-auto">
                <span dangerouslySetInnerHTML={{
                  __html: `\\(p = 2 \\times P(Z > |z_{\\rm obs}|)\\)`
                }} />{' '}
                <span dangerouslySetInnerHTML={{
                  __html: `\\(\\approx 2 \\times ${(pValue/2).toFixed(6)} \\approx ${pValue.toFixed(6)}\\)`
                }} />
              </p>
            )}
            {hypothesisType === 'right' && (
              <p className="mt-2 overflow-x-auto">
                <span dangerouslySetInnerHTML={{
                  __html: `\\(p = P(Z > z_{\\rm obs}) \\approx ${pValue.toFixed(6)}\\)`
                }} />
              </p>
            )}
            {hypothesisType === 'left' && (
              <p className="mt-2 overflow-x-auto">
                <span dangerouslySetInnerHTML={{
                  __html: `\\(p = P(Z < z_{\\rm obs}) \\approx ${pValue.toFixed(6)}\\)`
                }} />
              </p>
            )}
            <p className="mt-3">
              Since p-value = {pValue.toFixed(6)} {pValue < alpha ? '<' : '>'} <span dangerouslySetInnerHTML={{ __html: `\\(\\alpha = ${alpha}\\)` }} />,
              we <span className={pValue < alpha ? 'text-red-400 font-bold' : 'text-green-400 font-bold'}>
                {pValue < alpha ? 'reject' : 'fail to reject'}
              </span> <span dangerouslySetInnerHTML={{ __html: `\\(H_0\\)` }} />
            </p>
          </div>
        </div>

        {/* Conclusion */}
        <div className={`rounded-lg p-4 ${rejectH0 ? 'bg-red-900/20 border border-red-500/30' : 'bg-green-900/20 border border-green-500/30'}`}>
          <h4 className="font-bold text-white mb-3">Conclusion</h4>
          <div className="text-sm text-neutral-300">
            <p>
              {rejectH0 ? (
                <>
                  There is sufficient evidence at the {(alpha * 100)}% significance level to conclude that 
                  the mean strength has {hypothesisType === 'right' ? 'increased' : hypothesisType === 'left' ? 'decreased' : 'changed'} 
                  {' '}from {mu0} kg/cm².
                </>
              ) : (
                <>
                  There is insufficient evidence at the {(alpha * 100)}% significance level to conclude that 
                  the mean strength {hypothesisType === 'left' ? 'has decreased' : hypothesisType === 'right' ? 'has increased' : 'differs'} from {mu0} kg/cm².
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </VisualizationSection>
  );
});

const mu0 = 40;
const sigma = 1.2;

export default function TestForMeanKnownVariance() {
  const [hypothesisType, setHypothesisType] = useState('right');
  const [significanceLevel, setSignificanceLevel] = useState(0.05);
  const test = useMemo(() => meanTest({
    sampleData: SAMPLE_DATA, mu0, sigma, alpha: significanceLevel, hypothesisType,
  }), [hypothesisType, significanceLevel]);

  return (
    <VisualizationContainer className={styles.shell}
      title="Test for a Mean with Known Variance"
    >
      <div className="space-y-8">
        <BackToHub chapter={6} />

        <NormalTails test={test} side={hypothesisType} setSide={setHypothesisType}
          alpha={significanceLevel} setAlpha={setSignificanceLevel} />

        {/* Introduction */}
        <VisualizationSection>
          <div className="text-center space-y-6">
            <div className="flex items-center justify-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                <Target className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-3xl font-bold text-white mb-2">Manufacturing Quality Control</h3>
                <p className="text-teal-400 font-medium">Z-Test for Known Variance</p>
              </div>
            </div>

            <div className="max-w-4xl mx-auto">
              <p className="text-neutral-300 text-lg leading-relaxed">
                A cement manufacturer has modified their production process. Components are supposed to have
                a mean strength of <span className="text-blue-400 font-semibold">μ = 40 kg/cm²</span> with known standard deviation
                <span className="text-teal-400 font-semibold">σ = 1.2 kg/cm²</span>.
                Assume independent, normally distributed strengths. We test a sample of <span className="text-purple-400 font-semibold">12 components</span> to determine if the process mean has changed.
              </p>
            </div>

            <HypothesisDisplay hypothesisType={hypothesisType} />
          </div>
        </VisualizationSection>

        {/* Learning Context Section */}
        <VisualizationSection>
          <InterpretationBox title="Learning Context" theme="blue">
            <p className="text-sm">
              A z-test compares a sample mean with a hypothesized mean when the population variance is known.
              While rare in practice, this case provides the clearest introduction to test construction and the relationship 
              between test statistics, critical values, and p-values.
            </p>
            <p className="text-sm mt-2">
              <strong>Practical Context:</strong> This test applies in manufacturing with established processes, 
              standardized testing with known precision, or when using measurement instruments with documented variability.
            </p>
            <p className="text-sm mt-2">
              <strong>Bridge to t-test:</strong> Once you master the z-test logic, transitioning to the t-test 
              (unknown variance) requires only adjusting for the additional uncertainty through degrees of freedom.
            </p>
          </InterpretationBox>
          
          <SemanticGradientGrid title="Key Components of a Two-Sided Test" theme="blue">
            <SemanticGradientCard
              title="Test Statistic"
              description="Standardized distance from null"
              formula={`\\[Z = \\frac{\\bar{X} - \\mu_0}{\\sigma/\\sqrt{n}}\\]`}
              note="Follows standard normal distribution under H₀"
              theme="purple"
            />
            <SemanticGradientCard
              title="Critical Value Method"
              description="Compare Z to threshold"
              formula={`\\[|Z| > z_{\\alpha/2}\\]`}
              note="Reject H₀ if test statistic exceeds critical value"
              theme="blue"
            />
            <SemanticGradientCard
              title="P-Value Method"
              description="Probability of extreme data"
              formula={`\\[p = P(|Z| > |z_{obs}|)\\]`}
              note="Reject H₀ if p-value < significance level α"
              theme="teal"
            />
            <SemanticGradientCard
              title="Confidence Interval"
              description="Range of plausible values"
              formula={`\\[\\bar{X} \\pm z_{\\alpha/2} \\cdot \\frac{\\sigma}{\\sqrt{n}}\\]`}
              note="Reject H₀ if μ₀ outside interval"
              theme="green"
            />
          </SemanticGradientGrid>
        </VisualizationSection>

        {/* When is Variance Known? */}
        <VisualizationSection className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 rounded-lg p-6 border border-amber-500/20">
          <h3 className="text-xl font-bold text-amber-400 mb-4">When is Variance Actually Known?</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-neutral-200 mb-3">Real Scenarios with Known σ</h4>
              <ul className="text-sm text-neutral-300 space-y-2">
                <li className="flex items-start">
                  <span className="text-amber-400 mr-2">•</span>
                  <span><strong>Manufacturing:</strong> A process model specifies the population variance</span>
                </li>
                <li className="flex items-start">
                  <span className="text-amber-400 mr-2">•</span>
                  <span><strong>Measurement instruments:</strong> Calibrated devices with known precision</span>
                </li>
                <li className="flex items-start">
                  <span className="text-amber-400 mr-2">•</span>
                  <span><strong>Quality control:</strong> An established standard deviation treated as fixed for this analysis</span>
                </li>
                <li className="flex items-start">
                  <span className="text-amber-400 mr-2">•</span>
                  <span><strong>Simulations:</strong> When we control the data generation process</span>
                </li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-neutral-200 mb-3">Z-test vs T-test: When to Use Which?</h4>
              <div className="text-sm text-neutral-300 space-y-3">
                <div className="bg-amber-900/20 rounded p-3">
                  <p className="font-semibold text-amber-300">Use Z-test when:</p>
                  <ul className="text-xs mt-1 space-y-1">
                    <li>• Population variance is truly known</li>
                    <li>• The sample mean is normal or well approximated by a normal distribution</li>
                    <li>• Independent observations with the same distribution</li>
                  </ul>
                </div>
                
                <div className="bg-orange-900/20 rounded p-3">
                  <p className="font-semibold text-orange-300">Use T-test when:</p>
                  <ul className="text-xs mt-1 space-y-1">
                    <li>• Population variance is unknown (most common)</li>
                    <li>• For small samples, check that the population is close to normal</li>
                    <li>• Estimating σ from the sample itself</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-4 p-3 bg-amber-900/30 rounded">
            <p className="text-sm text-amber-300">
              <span className="font-semibold">Note:</span> Historical estimates and calibration records alone do not make σ known. The z-test is often taught first
              because it's simpler mathematically, but the t-test is more commonly used in real applications.
            </p>
          </div>
        </VisualizationSection>

        {/* Mathematical Framework */}
        <MathematicalFramework />

        {/* Worked Example */}
        <WorkedExample
          test={test}
          sampleData={SAMPLE_DATA}
          mu0={mu0}
          sigma={sigma}
          alpha={significanceLevel}
          hypothesisType={hypothesisType}
        />

        {/* Key Insights */}
        <VisualizationSection className="bg-neutral-800/30 rounded-lg p-6">
          <h3 className="text-xl font-bold text-purple-400 mb-4">Key Insights</h3>
          
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div className="bg-neutral-800/50 rounded p-4">
              <h4 className="font-bold text-white mb-2">When to Use Z-Test</h4>
              <ul className="text-neutral-300 space-y-1">
                <li>• Population standard deviation σ is known</li>
                <li>• The sample mean is normal or approximately normal</li>
                <li>• Testing hypothesis about population mean μ</li>
                <li>• If σ unknown, use t-test instead</li>
              </ul>
            </div>
            
            <div className="bg-neutral-800/50 rounded p-4">
              <h4 className="font-bold text-white mb-2">Sample Size Effects</h4>
              <ul className="text-neutral-300 space-y-1">
                <li>• Larger n → Smaller standard error</li>
                <li>• For a fixed nonzero difference, smaller SE increases |Z|</li>
                <li>• More likely to detect true differences</li>
                <li>• Power increases with sample size</li>
              </ul>
            </div>
            
            <div className="bg-neutral-800/50 rounded p-4">
              <h4 className="font-bold text-white mb-2">Interpreting Results</h4>
              <ul className="text-neutral-300 space-y-1">
                <li>• Reject H₀: Evidence of change</li>
                <li>• Fail to reject: Insufficient evidence</li>
                <li>• Never "accept" the null hypothesis</li>
                <li>• Consider practical significance too</li>
              </ul>
            </div>
            
            <div className="bg-neutral-800/50 rounded p-4">
              <h4 className="font-bold text-white mb-2">Common Mistakes</h4>
              <ul className="text-neutral-300 space-y-1">
                <li>• Using z-test when σ is unknown</li>
                <li>• Ignoring normality assumptions</li>
                <li>• Confusing statistical/practical significance</li>
                <li>• Misinterpreting p-values</li>
              </ul>
            </div>
          </div>
        </VisualizationSection>
      </div>
    </VisualizationContainer>
  );
}
