"use client";
import React, { useState, useEffect, useRef, useCallback, useId } from "react";
import { useChartWidth } from '@/hooks/useChartWidth';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useMathJax } from '@/hooks/useMathJax';
import * as d3 from "../../utils/d3-utils";
import { 
  VisualizationContainer, 
  VisualizationSection,
  GraphContainer,
  ControlGroup
} from '../ui/VisualizationContainer';
import { colors, typography, components, formatNumber, cn, createColorScheme } from '../../lib/design-system';
import { RangeSlider, SliderPresets } from "../ui/RangeSlider";

// Use probability color scheme
const colorScheme = createColorScheme('probability');

export default function CoinFlipSimulation() {
  // State management
  const [counts, setCounts] = useState([0, 0]); // [heads, tails]
  const [trueProb, setTrueProb] = useState(0.5);
  const [sampleCount, setSampleCount] = useState(10);
  const [inputValue, setInputValue] = useState("10");
  
  const svgRef = useRef(null);
  const width = useChartWidth(svgRef, true);
  const compact = width < 440;
  const reducedMotion = useReducedMotion();
  const inputId = useId();
  const probability = useRef(0.5);
  const changeProbability = useCallback(value => {
    if (value === probability.current) return;
    probability.current = value;
    setTrueProb(value);
    setCounts([0, 0]);
  }, []);
  const contentRef = useMathJax([counts, trueProb, sampleCount, inputValue]);
  const scalesRef = useRef({ x0: null, x1: null, y: null });
  const elementsRef = useRef(null);
  const validCount = Number.isInteger(Number(inputValue)) && Number(inputValue) >= 1 && Number(inputValue) <= 1000;
  const totalFlips = counts[0] + counts[1];
  
  // Single flip handler
  function handleFlip() {
    const head = Math.random() < trueProb ? 1 : 0;
    setCounts(([h, t]) => [h + head, t + 1 - head]);
  }
  
  // Batch flip handler
  function handleMultipleFlip() {
    let headCount = 0;
    for (let i = 0; i < sampleCount; i++) {
      headCount += Math.random() < trueProb ? 1 : 0;
    }
    setCounts(([h, t]) => [h + headCount, t + (sampleCount - headCount)]);
  }
  
  // Reset simulation
  function handleReset() {
    setCounts([0, 0]);
    changeProbability(0.5);
    setSampleCount(10);
    setInputValue("10");
  }
  
  // Rebuild the axes only when the available width changes.
  useEffect(() => {
    const svg = d3.select(svgRef.current);
    if (!width) return;
    const height = compact ? 330 : 490;
    const margin = compact
      ? { top: 14, right: 6, bottom: 34, left: 36 }
      : { top: 18, right: 16, bottom: 44, left: 64 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    
    svg.selectAll("*").remove();
    svg.attr("viewBox", `0 0 ${width} ${height}`);
    
    // Background
    svg.append("rect")
      .attr("width", width)
      .attr("height", height)
      .attr("fill", "#0a0a0a")
      .style("pointer-events", "none");
    
    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Initialize data structure
    const initialData = [
      {
        state: "Observed",
        values: [
          { side: "Heads", value: 0, count: 0 },
          { side: "Tails", value: 0, count: 0 }
        ]
      },
      {
        state: "Theoretical",
        values: [
          { side: "Heads", value: 0.5 },
          { side: "Tails", value: 0.5 }
        ]
      }
    ];
    
    // Scales
    const x0 = d3.scaleBand()
      .domain(initialData.map(d => d.state))
      .range([0, innerWidth])
      .paddingInner(0.18).paddingOuter(0.04);
    
    const x1 = d3.scaleBand()
      .domain(initialData[0].values.map(d => d.side))
      .range([0, x0.bandwidth()])
      .padding(0.12);
    
    // Adjust y scale to leave room for legend
    const y = d3.scaleLinear()
      .domain([0, 1])
      .range([innerHeight, 60]); // Leave 60px at top for legend with safe padding
    
    scalesRef.current = { x0, x1, y };
    
    // Grid lines
    g.append("g")
      .attr("class", "grid")
      .style("pointer-events", "none")
      .call(d3.axisLeft(y)
        .ticks(5)
        .tickSize(-innerWidth)
        .tickFormat(""))
      .style("stroke-dasharray", "3,3")
      .style("opacity", 0.3)
      .selectAll("line")
      .style("stroke", colors.chart.grid);
    
    // X axis
    const xAxis = g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .style("pointer-events", "none")
      .call(d3.axisBottom(x0));
    
    xAxis.selectAll("path, line").attr("stroke", colors.chart.grid);
    xAxis.selectAll("text")
      .style("font-size", compact ? "11px" : "14px")
      .style("font-weight", "600")
      .attr("fill", colors.chart.text);
    
    // Y axis
    const yAxis = g.append("g")
      .style("pointer-events", "none")
      .call(d3.axisLeft(y)
        .ticks(5)
        .tickFormat(d3.format(".0%")));
    
    yAxis.selectAll("path, line").attr("stroke", colors.chart.grid);
    yAxis.selectAll("text")
      .style("font-size", compact ? "10px" : "12px")
      .attr("fill", colors.chart.text);
    
    // Y axis label
    if (!compact) g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 0 - margin.left)
      .attr("x", 0 - (innerHeight / 2))
      .attr("dy", "1em")
      .style("text-anchor", "middle")
      .style("font-size", "14px")
      .attr("fill", colors.chart.text)
      .text("Probability");
    
    // Create groups for observed and theoretical
    const groups = g.selectAll("g.state")
      .data(initialData)
      .enter().append("g")
      .attr("class", d => `state ${d.state.toLowerCase()}`)
      .attr("transform", d => `translate(${x0(d.state)},0)`);
    
    // Create bar groups for each value
    const barGroups = groups.selectAll("g.bar-group")
      .data(d => d.values.map(v => ({ ...v, state: d.state })))
      .enter().append("g")
      .attr("class", "bar-group");
    
    // Create bars
    const bars = barGroups.append("rect")
      .attr("class", "bar")
      .attr("x", d => x1(d.side))
      .attr("y", innerHeight)
      .attr("width", x1.bandwidth())
      .attr("height", 0)
      .attr("rx", 4)
      .attr("fill", d => {
        if (d.state === "Observed") {
          return d.side === "Heads" ? colorScheme.chart.primary : colorScheme.chart.secondary;
        } else {
          return d.side === "Heads" ? colorScheme.chart.primary : colorScheme.chart.secondary;
        }
      })
      .attr("opacity", d => d.state === "Theoretical" ? 0.6 : 0.8)
      .style("cursor", d => d.state === "Theoretical" ? "ns-resize" : "default")
      .style("transition", "opacity 150ms ease-in-out");
    
    // Add drag handles for theoretical bars
    const handleWidth = Math.min(x1.bandwidth(), 40);
    const handles = barGroups.filter(d => d.state === "Theoretical")
      .append("rect")
      .attr("class", "drag-handle")
      .attr("x", d => x1(d.side) + x1.bandwidth() / 2 - handleWidth / 2)
      .attr("y", d => y(d.value) - 6)
      .attr("width", handleWidth)
      .attr("height", 12)
      .attr("rx", 6)
      .attr("fill", "white")
      .attr("opacity", 0.3)
      .style("cursor", "ns-resize")
      .style("transition", "opacity 150ms ease-in-out");
    
    // Hover effects for theoretical bars
    g.selectAll(".theoretical .bar-group")
      .on("mouseover", function() {
        const group = d3.select(this);
        group.select(".bar")
          .style("transition", "opacity 150ms ease-in-out")
          .attr("opacity", 0.8);
        group.select(".drag-handle")
          .style("transition", "opacity 150ms ease-in-out")
          .attr("opacity", 0.6);
      })
      .on("mouseout", function() {
        const group = d3.select(this);
        group.select(".bar")
          .style("transition", "opacity 150ms ease-in-out")
          .attr("opacity", 0.6);
        group.select(".drag-handle")
          .style("transition", "opacity 150ms ease-in-out")
          .attr("opacity", 0.3);
      });
    
    // Drag behavior for theoretical bars
    let dragProb;
    
    g.selectAll(".theoretical .bar-group")
      .call(
        d3.drag()
          .on("start", function(event, d) {
            const group = d3.select(this);
            dragProb = probability.current;
            
            // Remove transitions during drag
            group.selectAll(".bar, .drag-handle")
              .style("transition", "none");
            g.selectAll(".value")
              .style("transition", "none");
              
            // Change handle color to indicate active dragging
            group.select(".drag-handle")
              .attr("fill", "#60a5fa")
              .attr("opacity", 1);
          })
          .on("drag", function(event, d) {
            const share = Math.max(0, Math.min(1, y.invert(event.y)));
            dragProb = Math.round((d.side === 'Heads' ? share : 1 - share) * 100) / 100;
            updateTheoreticalBars(dragProb);
          })
          .on("end", function(event, d) {
            const group = d3.select(this);
            
            // Restore transitions
            g.selectAll(".theoretical .bar, .theoretical .drag-handle")
              .style("transition", "opacity 150ms ease-in-out");
            g.selectAll(".value")
              .style("transition", "opacity 150ms ease-in-out");
              
            // Reset handle color
            group.select(".drag-handle")
              .attr("fill", "white")
              .attr("opacity", 0.3);
              
            // Update React state
            changeProbability(dragProb);
          })
      );
    
    // Value labels
    const valueLabels = barGroups.append("text")
      .attr("class", "value")
      .attr("x", d => x1(d.side) + x1.bandwidth() / 2)
      .attr("y", innerHeight - 5)
      .attr("text-anchor", "middle")
      .attr("fill", colors.chart.text)
      .style("font-size", compact ? "11px" : "14px")
      .style("font-weight", "600")
      .style("pointer-events", "none")
      .text("0.00%");
    
    // Count labels for observed
    const countLabels = barGroups.filter(d => d.state === "Observed")
      .append("text")
      .attr("class", "count")
      .attr("display", compact ? "none" : null)
      .attr("x", d => x1(d.side) + x1.bandwidth() / 2)
      .attr("y", innerHeight - 20)
      .attr("text-anchor", "middle")
      .attr("fill", colors.chart.text)
      .style("font-size", "12px")
      .style("opacity", 0.8)
      .style("pointer-events", "none")
      .text("n = 0");
    
    // A single legend leaves space for both pairs of bars on a phone.
    const key = g.append('g').attr('transform', `translate(${innerWidth / 2 - 68}, 0)`);
    initialData[0].values.forEach(({ side }, i) => {
      key.append('rect').attr('x', i * 78).attr('width', 12).attr('height', 12)
        .attr('rx', 2).attr('fill', i ? colorScheme.chart.secondary : colorScheme.chart.primary);
      key.append('text').attr('x', i * 78 + 18).attr('y', 10)
        .attr('fill', colors.chart.text).attr('font-size', '12px').text(side);
    });
    elementsRef.current = { g };

    // Helper function to update theoretical bars
    function updateTheoreticalBars(prob) {
      const y = scalesRef.current.y;
      const theoreticalData = [
        { side: "Heads", value: prob },
        { side: "Tails", value: 1 - prob }
      ];
      
      g.selectAll(".theoretical .bar-group").each(function(d, i) {
        const group = d3.select(this);
        const newData = theoreticalData.find(td => td.side === d.side);
        
        group.select(".bar")
          .attr("y", y(newData.value))
          .attr("height", innerHeight - y(newData.value));
          
        group.select(".drag-handle")
          .attr("y", y(newData.value) - 6);
          
        group.select(".value")
          .attr("y", y(newData.value) - 10)
          .text(`${(newData.value * 100).toFixed(compact ? 0 : 1)}%`);
      });
    }
    
    updateTheoreticalBars(probability.current);
    return () => {
      svg.selectAll('*').interrupt();
      elementsRef.current = null;
    };
  }, [changeProbability, compact, width]);
  
  // Update visualization when data changes
  useEffect(() => {
    if (!elementsRef.current) return;
    
    const [heads, tails] = counts;
    const total = totalFlips;
    const { x1, y } = scalesRef.current;
    const innerHeight = y(0);
    
    // Calculate observed probabilities
    let observedHeadsProb, observedTailsProb;
    if (total === 0) {
      observedHeadsProb = 0;
      observedTailsProb = 0;
    } else {
      observedHeadsProb = heads / total;
      observedTailsProb = tails / total;
    }
    
    const observedData = [
      { side: "Heads", value: observedHeadsProb, count: heads },
      { side: "Tails", value: observedTailsProb, count: tails }
    ];
    
    const theoreticalData = [
      { side: "Heads", value: trueProb },
      { side: "Tails", value: 1 - trueProb }
    ];
    
    // Update observed bars
    elementsRef.current.g.selectAll(".observed .bar-group").each(function(d, i) {
      const group = d3.select(this);
      const newData = observedData.find(od => od.side === d.side);
      
      group.select(".bar")
        .transition()
        .duration(reducedMotion ? 0 : 180)
        .attr("y", y(newData.value))
        .attr("height", innerHeight - y(newData.value));
        
      group.select(".value")
        .transition()
        .duration(reducedMotion ? 0 : 180)
        .attr("y", newData.value > 0 ? y(newData.value) - 5 : innerHeight - 5)
        .text(total ? `${(newData.value * 100).toFixed(compact ? 0 : 1)}%` : '—');
        
      group.select(".count")
        .attr('display', compact || newData.value < 0.09 ? 'none' : null)
        .transition()
        .duration(reducedMotion ? 0 : 180)
        .attr("y", newData.value > 0 ? y(newData.value) + 20 : innerHeight - 20)
        .text(`n = ${newData.count}`);
    });
    
    // Update theoretical bars
    elementsRef.current.g.selectAll(".theoretical .bar-group").each(function(d, i) {
      const group = d3.select(this);
      const newData = theoreticalData.find(td => td.side === d.side);
      
      group.select(".bar")
        .transition()
        .duration(reducedMotion ? 0 : 180)
        .attr("y", y(newData.value))
        .attr("height", innerHeight - y(newData.value));
        
      group.select(".drag-handle")
        .transition()
        .duration(reducedMotion ? 0 : 180)
        .attr("y", y(newData.value) - 6);
        
      group.select(".value")
        .transition()
        .duration(reducedMotion ? 0 : 180)
        .attr("y", y(newData.value) - 10)
        .text(`${(newData.value * 100).toFixed(compact ? 0 : 1)}%`);
    });
    
  }, [compact, counts, reducedMotion, totalFlips, trueProb, width]);

  // Calculate statistics
  let observedHeadsProb;
  if (totalFlips === 0) {
    observedHeadsProb = 0;
  } else {
    observedHeadsProb = counts[0] / totalFlips;
  }
  
  const difference = totalFlips > 0 ? Math.abs(observedHeadsProb - trueProb) : 0;
  const standardError = totalFlips > 0 ? Math.sqrt(trueProb * (1 - trueProb) / totalFlips) : 0;
  
  return (
    <VisualizationContainer title="Law of Large Numbers: Bernoulli Trials" className="p-2">
      <div ref={contentRef} className="flex flex-col lg:flex-row gap-4">
        {/* Left Panel */}
        <div className="lg:w-1/3 space-y-3">
          <VisualizationSection className="p-3">
            <p className={cn(typography.description, "text-sm leading-relaxed")}>
              The Law of Large Numbers states that as the number of independent trials increases, 
              the sample proportion <span dangerouslySetInnerHTML={{ __html: `\\(\\hat{p}\\)` }} /> converges 
              to the true probability <span dangerouslySetInnerHTML={{ __html: `\\(p\\)` }} /> with 
              standard error <span dangerouslySetInnerHTML={{ __html: `\\(SE = \\sqrt{\\frac{p(1-p)}{n}}\\)` }} />.
            </p>
          </VisualizationSection>
          
          <VisualizationSection className="p-3">
            <h4 className="text-base font-bold text-white mb-3">Parameters</h4>
            
            <div className="space-y-3">
              <div>
                <label htmlFor={inputId} className="block text-sm font-medium text-neutral-300 mb-1">
                  Probability of heads <span dangerouslySetInnerHTML={{ __html: `\\(p\\)` }} />
                </label>
                <RangeSlider
                  value={trueProb}
                  id={inputId}
                  onChange={changeProbability}
                  {...SliderPresets.probability}
                />
                <p className="text-xs text-neutral-400 mt-1">
                  Changing the probability with the slider or bars starts a new sample.
                </p>
              </div>
            </div>
            
            <ControlGroup label="Trials per batch">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  aria-label="Trials per batch"
                  aria-invalid={!validCount}
                  min="1"
                  max="1000"
                  value={inputValue}
                  onChange={e => {
                    setInputValue(e.target.value);
                    const num = Number(e.target.value);
                    if (Number.isInteger(num) && num >= 1 && num <= 1000) setSampleCount(num);
                  }}
                  onBlur={() => inputValue === "" && setInputValue(String(sampleCount))}
                  className={cn(components.input, "w-24")}
                />
                <span className="text-sm text-neutral-400">trials</span>
              </div>
              {!validCount && <p role="alert" className="text-sm text-amber-300">Enter a whole number from 1 to 1000.</p>}
            </ControlGroup>
            
            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  onClick={handleFlip}
                  className={cn(
                    "flex-1 px-3 py-1.5 rounded text-sm font-medium transition-colors",
                    "bg-blue-600 hover:bg-blue-700 text-white"
                  )}
                >
                  Single Trial
                </button>
                <button
                  disabled={!validCount}
                  onClick={handleMultipleFlip}
                  className={cn(
                    "flex-1 px-3 py-1.5 rounded text-sm font-medium transition-colors",
                    "bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                  )}
                >
                  {validCount ? `Run ${sampleCount} ${sampleCount === 1 ? 'Trial' : 'Trials'}` : 'Run trials'}
                </button>
              </div>
              <button
                onClick={handleReset}
                className={cn(
                  "w-full px-3 py-1.5 rounded text-sm font-medium transition-colors",
                  "bg-neutral-700 hover:bg-neutral-600 text-white"
                )}
              >
                Reset Simulation
              </button>
            </div>
          </VisualizationSection>
          
          <VisualizationSection className="p-3">
            <h4 className="text-base font-bold text-white mb-3">Sample Statistics</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-400">Total Trials <span dangerouslySetInnerHTML={{ __html: `\\((n)\\)` }} />:</span>
                <span className="font-mono text-white">{totalFlips}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">Successes (Heads):</span>
                <span className="font-mono text-white">{counts[0]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">Failures (Tails):</span>
                <span className="font-mono text-white">{counts[1]}</span>
              </div>
              <div className="border-t border-neutral-700 pt-2">
                <div className="flex justify-between">
                  <span className="text-neutral-400">
                    Sample Proportion <span dangerouslySetInnerHTML={{ __html: `\\(\\hat{p}\\)` }} />:
                  </span>
                  <span className="font-mono text-white">{totalFlips ? observedHeadsProb.toFixed(4) : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">True Probability <span dangerouslySetInnerHTML={{ __html: `\\(p\\)` }} />:</span>
                  <span className="font-mono text-white">{(trueProb).toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Absolute Error:</span>
                  <span className="font-mono text-white">{totalFlips ? difference.toFixed(4) : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Standard error</span>
                  <span className="font-mono text-white">{totalFlips ? standardError.toFixed(4) : '—'}</span>
                </div>
              </div>
            </div>
          </VisualizationSection>

          <VisualizationSection className="px-3 pb-3 text-sm leading-relaxed text-neutral-300">
            {totalFlips === 0 ? (
              <p>Try ten tosses. Does the proportion of heads move closer to the chosen probability with every new toss?</p>
            ) : (
              <p>
                You observed <span dangerouslySetInnerHTML={{ __html: `\\(\\hat{p} ${Number(observedHeadsProb.toFixed(3)) === observedHeadsProb ? '=' : '\\approx'} ${observedHeadsProb.toFixed(3)}\\)` }} />
                {' '}with <span dangerouslySetInnerHTML={{ __html: `\\(p = ${trueProb}\\)` }} />.
                {standardError === 0
                  ? ' Every toss has the same outcome at this probability.'
                  : ' Four times as many independent tosses would halve the standard error. The observed gap can grow from one toss to the next.'}
              </p>
            )}
          </VisualizationSection>
        </div>

        {/* Right Panel - Visualization */}
        <div className="lg:w-2/3">
          <GraphContainer height="auto">
            <svg ref={svgRef} role="img" aria-label={totalFlips
              ? `Heads in ${counts[0]} of ${totalFlips} trials. Probability of heads ${trueProb}.`
              : `No trials yet. Probability of heads ${trueProb}.`}
              style={{ width: "100%", display: "block", height: "auto" }} />
          </GraphContainer>
        </div>
      </div>
    </VisualizationContainer>
  );
}
