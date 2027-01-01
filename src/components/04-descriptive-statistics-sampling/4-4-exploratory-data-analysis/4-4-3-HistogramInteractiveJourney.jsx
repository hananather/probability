"use client";

import React, { useState, useEffect, useId, useRef, useMemo } from "react";
import * as d3 from "@/utils/d3-utils";
import jStat from "jstat";
import {
  VisualizationContainer,
  GraphContainer,
  VisualizationSection,
  ControlGroup,
  StatsDisplay
} from "@/components/ui/VisualizationContainer";
import { createColorScheme } from "@/lib/design-system";
import { Button } from "@/components/ui/button";
import { RangeSlider } from "@/components/ui/RangeSlider";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Info } from "lucide-react";
import SharedNavigation from "../shared/SharedNavigation";

const colorScheme = createColorScheme('sampling');

function drawSample(size) {
  return Array.from({ length: size }, () => jStat.normal.sample(0, 1));
}

function histogram(data, count) {
  if (!data.length) return [];
  const [min, max] = d3.extent(data);
  const [lo, hi] = min === max ? [min - 0.5, max + 0.5] : [min, max];
  // Only internal boundaries. D3 includes the right endpoint of the final bin.
  const edges = d3.range(1, count).map(i => lo + (hi - lo) * i / count);
  return d3.histogram().domain([lo, hi]).thresholds(edges)(data);
}

function interval(bin, index, bins) {
  return `[${bin.x0.toFixed(3)}, ${bin.x1.toFixed(3)}${index === bins.length - 1 ? ']' : ')'}`;
}

function BinCounts({ bins, label }) {
  return (
    <table className="w-full text-sm text-neutral-300 tabular-nums">
      <caption className="py-2 text-left font-medium text-white">{label} ({bins.length} bins)</caption>
      <thead><tr><th scope="col" className="text-left">Interval</th><th scope="col" className="text-right">Count</th></tr></thead>
      <tbody>
        {bins.map((bin, i) => (
          <tr key={i}>
            <th scope="row" className="text-left font-normal">{interval(bin, i, bins)}</th>
            <td className="text-right">{bin.length}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const HistogramInteractiveJourney = () => {
  const [stage, setStage] = useState(0);
  const stageHeading = useRef(null);
  const previousStage = useRef(stage);

  useEffect(() => {
    if (stage === previousStage.current) return;
    previousStage.current = stage;
    const heading = stageHeading.current;
    heading.focus({ preventScroll: true });
    const { top, bottom } = heading.getBoundingClientRect();
    if (top < 72 || bottom > window.innerHeight) {
      heading.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    }
  }, [stage]);

  const [manualBins, setManualBins] = useState(10);
  const [showReference, setShowReference] = useState(false);
  const [data, setData] = useState([]);
  const [width, setWidth] = useState(640);
  const svgRef = useRef(null);
  const gradientId = useId();

  useEffect(() => {
    setData(drawSample(100));
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setWidth(Math.max(240, Math.round(entry.contentRect.width)));
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const sampleSize = data.length || 100;
  const referenceCount = Math.ceil(Math.sqrt(sampleSize));
  const comparing = showReference && stage >= 2;
  const bins = useMemo(() => histogram(data, manualBins), [data, manualBins]);
  const reference = useMemo(() => comparing ? histogram(data, referenceCount) : [], [comparing, data, referenceCount]);

  useEffect(() => {
    if (!svgRef.current || !bins.length) return;
    const svg = d3.select(svgRef.current);
    const height = 360;
    const margin = { top: 20, right: 18, bottom: 70, left: 56 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    svg.attr("viewBox", `0 0 ${width} ${height}`);

    // Clear previous content
    svg.selectAll("*").remove();

    // Add background for visibility
    svg.append("rect")
      .attr("width", width)
      .attr("height", height)
      .attr("fill", "transparent")
      .attr("stroke", "#374151")
      .attr("stroke-width", 1);

    // Create container
    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleLinear()
      .domain([bins[0].x0, bins[bins.length - 1].x1])
      .range([0, innerWidth]);

    // Different bin widths require density so area represents the same fraction of the sample.
    const density = bin => bin.length / (sampleSize * (bin.x1 - bin.x0));
    const yScale = d3.scaleLinear()
      .domain([0, d3.max([...bins, ...reference], density) * 1.05])
      .nice(5)
      .range([innerHeight, 0]);

    // Add gradient for bars
    const gradient = svg.append("defs")
      .append("linearGradient")
      .attr("id", gradientId)
      .attr("gradientUnits", "userSpaceOnUse")
      .attr("x1", 0).attr("y1", innerHeight)
      .attr("x2", 0).attr("y2", 0);

    gradient.append("stop")
      .attr("offset", "0%")
      .attr("stop-color", colorScheme.chart.primary)
      .attr("stop-opacity", 0.6);

    gradient.append("stop")
      .attr("offset", "100%")
      .attr("stop-color", colorScheme.chart.secondary)
      .attr("stop-opacity", 0.9);

    const drawBars = (values, className) => g.selectAll(`.${className}`)
      .data(values)
      .enter().append("rect")
      .attr("class", className)
      .attr("x", d => xScale(d.x0))
      .attr("width", d => xScale(d.x1) - xScale(d.x0))
      .attr("y", d => yScale(density(d)))
      .attr("height", d => innerHeight - yScale(density(d)));

    const bars = drawBars(bins, "bar")
      .attr("fill", `url(#${gradientId})`)
      .attr("stroke", "#171717")
      .attr("stroke-width", 0.5);
    bars.append("title").text((bin, i) => `${interval(bin, i, bins)} · Count: ${bin.length}`);

    if (reference.length) {
      drawBars(reference, "reference-bar")
        .attr("fill", "none")
        .attr("stroke", colorScheme.chart.tertiary)
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "5,3")
        .attr("pointer-events", "none");
    }

    // Draw axes
    const xAxis = g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).ticks(width < 400 ? 4 : 6));

    xAxis.selectAll("path, line").attr("stroke", "#6b7280");
    xAxis.selectAll("text")
      .attr("fill", "#d1d5db")
      .style("text-anchor", "end")
      .attr("dx", "-.8em")
      .attr("dy", ".15em")
      .attr("transform", "rotate(-45)");

    const yAxis = g.append("g")
      .call(d3.axisLeft(yScale).ticks(5));

    yAxis.selectAll("path, line").attr("stroke", "#6b7280");
    yAxis.selectAll("text").attr("fill", "#d1d5db");

    // Axis labels
    g.append("text")
      .attr("transform", `translate(${innerWidth / 2}, ${innerHeight + 65})`)
      .style("text-anchor", "middle")
      .attr("fill", "#ffffff")
      .text("Value");

    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 0 - margin.left)
      .attr("x", 0 - (innerHeight / 2))
      .attr("dy", "1em")
      .style("text-anchor", "middle")
      .attr("fill", "#ffffff")
      .text("Density");
  }, [bins, reference, sampleSize, gradientId, width]);

  // Stage content
  const stages = [
    {
      title: "Stage 1: How bins change the picture",
      description: "Each bin groups observations in one interval. The sample stays fixed as you move the slider.",
      task: "Compare 5 bins with 50 bins. What detail appears as the bins get narrower?",
      hint: "Look for gaps between neighbouring bars."
    },
    {
      title: "Stage 2: Which features persist?",
      description: `You are looking at the same ${sampleSize} observations from a standard normal distribution.`,
      task: "Try 8, 12 and 16 bins. Which peaks and gaps appear in all three views?",
      hint: "Check whether the centre stays in the same place when a peak splits."
    },
    {
      title: "Stage 3: The square root rule",
      description: "Rounding the square root of the sample size up gives a starting point for choosing bins.",
      task: `Show the dashed outline for ${referenceCount} bins. Compare it with ${referenceCount * 2} bins on the same sample.`
    },
    {
      title: "Stage 4: Change the sample size",
      description: "Changing the sample size draws a new sample. Changing the bin count keeps those observations.",
      task: "Set the sample size to 200. Compare 10, 15 and 25 bins. Which features would you report?"
    }
  ];

  const currentStage = stages[stage];

  return (
    <VisualizationContainer
      title="4.4.3 Choosing Histogram Bins"
      className="min-w-0 p-3 sm:p-5"
    >
      {/* Progress bar */}
      <div className="mb-6">
        <ProgressBar
          current={stage + 1}
          total={stages.length}
          showCounter={false}
          animated={false}
          label={`Stage ${stage + 1} of ${stages.length}`}
        />
      </div>

      {/* Stage information */}
      <div className="mb-6 p-4 bg-gradient-to-r from-blue-900/30 to-purple-900/30 rounded-lg border border-blue-600/30">
        <h3 ref={stageHeading} tabIndex={-1} className="scroll-mt-24 text-lg font-semibold text-blue-400 mb-2">
          {currentStage.title}
        </h3>
        <p className="text-gray-300 mb-3">{currentStage.description}</p>
        <div className="flex items-start gap-2">
          <Info className="w-5 h-5 text-cyan-400 mt-0.5" />
          <p className="text-sm text-cyan-300">{currentStage.task}</p>
        </div>
        {currentStage.hint && stage < 2 && (
          <div className="mt-2 text-sm text-gray-400 italic">
            Hint: {currentStage.hint}
          </div>
        )}
      </div>

      {/* Controls */}
      <VisualizationSection>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ControlGroup>
            <RangeSlider
              label="Number of bins"
              className="flex-wrap [&_input]:min-w-0 [&_input]:basis-24"
              value={manualBins}
              onChange={setManualBins}
              min={5}
              max={50}
              step={1}
            />
            {bins.length > 0 && (
              <p className="text-sm text-gray-400">Bin width ≈ {(bins[0].x1 - bins[0].x0).toFixed(3)}</p>
            )}
          </ControlGroup>

          <ControlGroup>
            {stage >= 3 ? (
              <>
                <RangeSlider
                  label="Sample size"
                  className="flex-wrap [&_input]:min-w-0 [&_input]:basis-24"
                  value={sampleSize}
                  onChange={size => setData(drawSample(size))}
                  min={50}
                  max={500}
                  step={50}
                />
                <div className="text-sm text-gray-400">
                  Starting point for this sample: {referenceCount} bins
                </div>
              </>
            ) : (
              <div className="text-center p-4">
                <p className="text-sm text-gray-400">
                  Sample size: {sampleSize} data points
                </p>
              </div>
            )}
          </ControlGroup>
        </div>

        {/* Formula display for stage 3 */}
        {stage >= 2 && (
          <div className="mt-6 p-4 bg-gray-800/50 rounded-lg text-center">
            <h4 className="text-lg font-semibold text-cyan-400 mb-2">The Square Root Rule</h4>
            <div className="text-2xl font-mono text-white">
              k = ⌈√{sampleSize}⌉ = {referenceCount}
            </div>
            <p className="text-sm text-gray-300 mt-2">
              Round √n up to the next whole number when needed. Try neighbouring bin counts too.
            </p>
            <Button
              onClick={() => setShowReference(previous => !previous)}
              variant="neutral"
              size="sm"
              className="mt-3 min-h-11 h-auto max-w-full whitespace-normal"
            >
              {showReference ? 'Hide' : 'Show'} reference bins
            </Button>
          </div>
        )}
      </VisualizationSection>

      {/* Main visualization */}
      <p className="mt-4 mb-2 text-sm text-neutral-300">
        Each bar’s area represents the fraction of observations in its interval. Height is that fraction divided by bin width.
        {comparing && <span className="block mt-1 text-amber-300">Dashed outline: {referenceCount} reference bins. Filled bars: {manualBins} selected bins.</span>}
      </p>
      <GraphContainer height="380px" className="p-2">
        <svg
          ref={svgRef}
          className="block w-full h-full"
          role="img"
          aria-label={`Histogram of ${sampleSize} observations in ${manualBins} bins${comparing ? `, compared with ${referenceCount} reference bins` : ''}`}
        />
      </GraphContainer>
      <details className="my-4">
        <summary className="cursor-pointer text-sm text-cyan-300">View bin counts and intervals</summary>
        <p className="mt-2 text-sm text-neutral-300">Boundaries are rounded for display. Each bin includes its left endpoint. Only the last includes its right endpoint.</p>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <BinCounts bins={bins} label="Selected" />
          {comparing && <BinCounts bins={reference} label="Reference" />}
        </div>
      </details>

      {/* Statistics display */}
      <StatsDisplay
        stats={[
          { label: "Data Points", value: sampleSize },
          { label: "Current Bins", value: manualBins },
          { label: "Total counted", value: bins.reduce((sum, bin) => sum + bin.length, 0) },
          { label: "Empty bins", value: bins.filter(bin => !bin.length).length }
        ]}
      />

      {/* Navigation with arrow key support */}
      <SharedNavigation
        currentStep={stage}
        totalSteps={stages.length}
        onNavigate={setStage}
        showProgress={false}
        nextLabel="Next Stage"
        previousLabel="Previous Stage"
      />

      {/* Learning summary for final stage */}
      {stage === 3 && (
        <div className="mt-6 p-4 bg-green-900/20 border border-green-600/30 rounded-lg">
          <h4 className="font-semibold text-green-400 mb-2">Choosing a bin count</h4>
          <ul className="space-y-1 text-sm text-gray-300">
            <li>Wide bins can hide separate peaks.</li>
            <li>Narrow bins can make random variation look like a pattern.</li>
            <li>Start with ⌈√n⌉ bins and check which features persist as the width changes.</li>
          </ul>
        </div>
      )}

    </VisualizationContainer>
  );
};

export default HistogramInteractiveJourney;
