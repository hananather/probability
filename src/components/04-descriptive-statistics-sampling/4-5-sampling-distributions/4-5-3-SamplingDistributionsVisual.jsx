"use client";
import { useState } from "react";
import CLTSimulation from "@/components/shared/CLTSimulation";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowDown, Eye, Sparkles, Lightbulb } from "lucide-react";

export default function WhatAreSamplingDistributionsVisualFirst() {
  const [sampleCount, setSampleCount] = useState(0);
  const hint = sampleCount === 0
    ? 'Choose “Drop Samples” to see where the first sample mean falls.'
    : sampleCount === 1
      ? 'One sample mean is on the chart. Where do you expect the next one to fall?'
      : `You’ve collected ${sampleCount} sample means. Keep n fixed and draw more samples to see the shape more clearly.`;

  return (
    <div className="w-full space-y-6">
      {/* Title with visual emphasis */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-white">What is a Sampling Distribution?</h1>
        <p className="text-lg text-neutral-300">Watch the pattern emerge, then we'll explain what you're seeing</p>
      </div>

      <div className="space-y-3">
        <CLTSimulation onSampleCountChange={setSampleCount} />
        <p className="flex items-start gap-2 rounded-lg border border-purple-500/50 bg-neutral-900 p-3 text-sm text-neutral-300">
          <Lightbulb className="h-5 w-5 shrink-0 text-purple-400" aria-hidden="true" />
          {hint}
        </p>
      </div>

      {/* Educational content follows the visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        {/* What You Just Saw */}
        <Card className="bg-neutral-900 border-neutral-700">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Eye className="w-5 h-5 text-purple-400" />
              What You Just Witnessed
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-purple-400 font-bold">1</span>
                </div>
                <div>
                  <p className="text-neutral-300">
                    <span className="font-semibold text-white">Original Distribution (Top):</span> The default Beta(2, 5) distribution is right-skewed.
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-purple-400 font-bold">2</span>
                </div>
                <div>
                  <p className="text-neutral-300">
                    <span className="font-semibold text-white">Sampling Process:</span> We repeatedly took samples of size n, calculated each sample's mean, and collected those means.
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-purple-400 font-bold">3</span>
                </div>
                <div>
                  <p className="text-neutral-300">
                    <span className="font-semibold text-white">The Pattern (Bottom):</span> The histogram estimates the sampling distribution of the mean for the chosen n.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Why This Matters */}
        <Card className="bg-neutral-900 border-neutral-700">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-400" />
              Why This Matters
            </h3>
            <div className="space-y-3 text-sm text-neutral-300">
              <p>
                <span className="font-semibold text-white">Predictability from Randomness:</span> Even though individual samples vary randomly, the pattern of sample means is predictable!
              </p>
              
              <p>
                <span className="font-semibold text-white">Foundation of Inference:</span> This predictable pattern lets us make statements about populations based on samples.
              </p>
              
              <p>
                <span className="font-semibold text-white">Sampling Conditions:</span> Here each sample contains n independent draws from the same Beta distribution.
              </p>
              
              <div className="mt-4 p-3 bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-lg border border-purple-500/30">
                <p className="text-xs font-semibold text-purple-300 uppercase tracking-wide mb-1">Key Insight</p>
                <p className="text-sm text-white">
                  Increasing n reduces the spread of the sample means. Drawing more samples at the same n improves the histogram’s estimate of that spread.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mathematical Foundation */}
      <Card className="bg-neutral-900 border-neutral-700">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold text-white mb-4">The Mathematical Foundation</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Population */}
            <div className="bg-neutral-800 p-4 rounded-lg">
              <h4 className="text-sm font-semibold text-green-400 mb-2">Population</h4>
              <div className="space-y-2">
                <p className="text-sm text-neutral-300">Original distribution with:</p>
                <div className="font-mono text-sm space-y-1">
                  <div>Mean: <span className="text-green-400">μ</span></div>
                  <div>Std Dev: <span className="text-green-400">σ</span></div>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="hidden md:flex items-center justify-center">
              <ArrowDown className="w-6 h-6 text-neutral-500 rotate-[-90deg]" />
            </div>

            {/* Sampling Distribution */}
            <div className="bg-neutral-800 p-4 rounded-lg border border-purple-500/30">
              <h4 className="text-sm font-semibold text-purple-400 mb-2">Sampling Distribution of X̄</h4>
              <div className="space-y-2">
                <p className="text-sm text-neutral-300">Distribution of sample means:</p>
                <div className="font-mono text-sm space-y-1">
                  <div>Mean: <span className="text-purple-400">μx̄ = μ</span></div>
                  <div>Std Error: <span className="text-purple-400">σx̄ = σ/√n</span></div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-blue-900/20 rounded-lg border border-blue-500/30">
            <h4 className="text-sm font-semibold text-blue-400 mb-2">Central Limit Theorem</h4>
            <p className="text-sm text-neutral-300">
              For large n, the distribution of X̄ is approximately normal. How large n must be depends on the population shape.
            </p>
            <div className="mt-2 text-center font-mono text-white">
              X̄ is approximately N(μ, σ²/n)
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Interactive Insights */}
      <Card className="bg-gradient-to-r from-purple-900/50 to-blue-900/50 border-purple-500/50">
        <CardContent className="p-6">
          <h3 className="text-lg font-bold text-white mb-4">Try These Experiments!</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <p className="font-semibold text-purple-300">🔬 Experiment 1: Sample Size</p>
              <p className="text-neutral-300">
                Draw samples at n = 1 and again at n = 50. Compare the spread of the sample means.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-blue-300">🔬 Experiment 2: Distribution Shape</p>
              <p className="text-neutral-300">
                Change α and β. For which shapes does the normal curve fit the histogram best at the same n?
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
