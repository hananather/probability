"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback, useId } from 'react';
import * as d3 from '@/utils/d3-utils';
import { jStat } from 'jstat';
import { 
  Compass, 
  Calculator, 
  Briefcase,
  Heart,
  Factory,
  TrendingUp,
  Check,
  ArrowLeft,
  Info,
  Play,
  Pause,
  CheckCircle
} from 'lucide-react';
import BackToHub from '../ui/BackToHub';
import SectionComplete from '@/components/ui/SectionComplete';
import { 
  VisualizationContainer, 
  VisualizationSection,
  GraphContainer,
  ControlGroup
} from '../ui/VisualizationContainer';
import { colors, typography, createColorScheme } from '@/lib/design-system';
import { useMathJax } from '@/hooks/useMathJax';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useLearningActivity } from '@/hooks/useLearningActivity';
import { planNormalMeanSampleSize, planEnrollmentForExpectedLoss, solveBudgetSampleSize } from '@/lib/statistics/sampleSizePlanning';

function useChartWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const nextWidth = Math.max(0, Math.floor(element.getBoundingClientRect().width));
      setWidth(previous => previous === nextWidth ? previous : nextWidth);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ref]);
  return width;
}

function FormulaScroll({ children, label, className = '' }) {
  return (
    <div
      className={`min-w-0 max-w-full overflow-x-auto rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 ${className}`}
      {...(label ? { role: 'region', 'aria-label': label, tabIndex: 0 } : {})}
    >
      <div className="w-max min-w-full">{children}</div>
    </div>
  );
}

function addChartLabel(axis, text, width, compact) {
  const label = axis.append('text')
    .attr('x', width / 2).attr('y', 50).attr('fill', 'white')
    .attr('text-anchor', 'middle').style('font-size', compact ? '12px' : '14px');
  if (width < 300 && text.includes(' (')) {
    const boundary = text.indexOf(' (');
    label.append('tspan').attr('x', width / 2).text(text.slice(0, boundary));
    label.append('tspan').attr('x', width / 2).attr('dy', 16).text(text.slice(boundary + 1));
  } else label.text(text);
}

// Learning modes
const LEARNING_MODES = {
  FOUNDATIONS: 'foundations',
  PRACTICE: 'practice',
  APPLICATIONS: 'applications'
};

// Mode colors
const MODE_COLORS = {
  [LEARNING_MODES.FOUNDATIONS]: '#10b981', // emerald
  [LEARNING_MODES.PRACTICE]: '#3b82f6',   // blue
  [LEARNING_MODES.APPLICATIONS]: '#8b5cf6' // purple
};

// Chapter 7 Design Patterns - Consistent Colors
const chapterColors = {
  primary: '#3b82f6',    // Blue
  secondary: '#14b8a6',  // Teal  
  tertiary: '#10b981',   // Emerald
  warning: '#fbbf24',    // Yellow
  error: '#ef4444',      // Red
  chart: {
    primary: '#14b8a6',    // Teal
    secondary: '#fbbf24',  // Yellow
    tertiary: '#3b82f6'    // Blue
  }
};

// Stage configuration
const SampleSizeJourney = {
  DISCOVER: {
    id: 'DISCOVER',
    title: 'Discover the Relationships',
    subtitle: <>How do n, E, <span dangerouslySetInnerHTML={{ __html: '\\(\\sigma\\)' }} />, and confidence interact?</>,
    icon: Compass,
    color: '#14b8a6',  // Teal
    gradient: 'from-teal-600 to-teal-700',
    sections: ['VisualExploration', 'InteractiveRelationships', 'FirstInsights']
  },
  CALCULATE: {
    id: 'CALCULATE',
    title: 'Calculation Practice',
    subtitle: 'Apply the formula with confidence',
    icon: Calculator,
    color: '#fbbf24',  // Yellow
    gradient: 'from-yellow-600 to-yellow-700',
    sections: ['FormulaDerivation', 'GuidedExamples', 'PracticeMode']
  },
  APPLY: {
    id: 'APPLY',
    title: 'Real-World Applications',
    subtitle: 'Balance precision, confidence, and cost',
    icon: Briefcase,
    color: '#3b82f6',  // Blue
    gradient: 'from-blue-600 to-blue-700',
    sections: ['CostAnalysis', 'ScenarioPlanning', 'OptimizationTool']
  }
};

// Learning Path Navigation Component
const LearningPathNavigation = React.memo(function LearningPathNavigation({ mode, onModeChange }) {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, [mode]);
  
  return (
    <div className="mb-8">
      <VisualizationSection className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50">
        <h2 className="text-2xl font-bold text-white mb-4">Learning Path</h2>
        
        <div role="group" aria-label="Learning path" className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {Object.entries(LEARNING_MODES).map(([key, value]) => {
            const isActive = mode === value;
            const color = MODE_COLORS[value];
            
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isActive}
                onClick={() => onModeChange(value)}
                className={`relative p-4 rounded-lg border-2 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${
                  isActive 
                    ? `bg-gradient-to-br from-${color}/20 to-${color}/10 border-${color}` 
                    : 'bg-gray-800/50 border-gray-600 hover:border-gray-500'
                }`}
                style={isActive ? { borderColor: color, background: `linear-gradient(to bottom right, ${color}20, ${color}10)` } : {}}
              >
                {isActive && (
                  <CheckCircle className="absolute top-2 right-2 w-4 h-4" style={{ color }} />
                )}
                
                <h3 className="font-semibold text-lg mb-1" style={{ color: isActive ? color : '#fff' }}>
                  {key.charAt(0) + key.slice(1).toLowerCase()}
                </h3>
                <p className="text-sm text-gray-400">
                  {value === LEARNING_MODES.FOUNDATIONS && "Core concepts and theory"}
                  {value === LEARNING_MODES.PRACTICE && "Calculators and examples"}
                  {value === LEARNING_MODES.APPLICATIONS && "Real-world scenarios"}
                </p>
              </button>
            );
          })}
        </div>
      </VisualizationSection>
      
      <div 
        ref={contentRef} 
        className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50 mt-4"
      >
        <div className="text-sm text-neutral-300 space-y-3">
          <p className="text-lg font-semibold text-white mb-3">
            Sample Size Determination: Balancing Precision, Confidence, and Cost
          </p>
          <p>
            Before collecting data, determine the optimal sample size using the relationship between 
            <strong className="text-emerald-400"> margin of error (E)</strong>, 
            <strong className="text-blue-400"> confidence level (1-α)</strong>, 
            and <strong className="text-purple-400"> population variance (σ²)</strong>.
          </p>
          <p>
            This formula plans an interval for a population mean using independent observations from the same population
            and a known population standard deviation σ. Coverage is exact for a normal population; otherwise,
            it uses an appropriate normal approximation for the sample mean.
          </p>
          
          <FormulaScroll className="bg-gray-800/50 rounded p-3 text-center" label="Sample size planning formula">
            <span dangerouslySetInnerHTML={{ __html: `\\[n = \\left(\\frac{z_{\\alpha/2} \\cdot \\sigma}{E}\\right)^2\\]` }} />
          </FormulaScroll>
          
          <p className="text-xs text-neutral-400">
            Progress through the learning modes to master sample size calculations.
          </p>
        </div>
      </div>
    </div>
  );
});

// Journey Progress Component
const JourneyProgress = React.memo(function JourneyProgress({ 
  stages, 
  currentStage, 
  completedActivities, 
  onStageSelect 
}) {
  return (
    <div className="mb-8">
      <div className="flex justify-between items-center mb-4">
        {Object.entries(stages).map(([key, stage], index) => {
          const Icon = stage.icon;
          const isActive = currentStage === key;
          const isCompleted = completedActivities.has(key);
          
          return (
            <div
              key={key}
              className="flex-1 mx-2"
            >
              <button
                onClick={() => onStageSelect(key)}
                className={`w-full p-4 rounded-lg border-2 transition-all ${
                  isActive 
                    ? 'shadow-lg' 
                    : 'hover:border-neutral-600'
                }`}
                style={{
                  borderColor: isActive ? stage.color : '#525252',
                  backgroundColor: isActive ? `${stage.color}20` : 'transparent'
                }}
              >
                <Icon 
                  className="w-8 h-8 mx-auto mb-2" 
                  style={{ color: isActive ? stage.color : '#e5e5e5' }}
                />
                <p className="font-semibold text-sm">{stage.title}</p>
                <p className="text-xs text-neutral-400 mt-1">{stage.subtitle}</p>
                {isCompleted && (
                  <div className="mt-2">
                    <Check className="w-5 h-5 mx-auto text-green-500" />
                  </div>
                )}
              </button>
              
              {index < Object.keys(stages).length - 1 && (
                <div className="absolute top-1/2 -right-4 transform -translate-y-1/2">
                  <ArrowLeft className="w-4 h-4 text-neutral-600 rotate-180" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Progress bar */}
      <div className="h-2 bg-neutral-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
          initial={{ width: '0%' }}
          animate={{ 
            width: `${(completedActivities.size / Object.keys(stages).length) * 100}%` 
          }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </div>
  );
});

// Mathematical Foundation Component
const MathematicalFoundation = React.memo(function MathematicalFoundation() {
  const contentRef = useRef(null);
  const [showDerivation, setShowDerivation] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  
  useMathJax(contentRef, [showDerivation, currentStep]);
  
  const derivationSteps = [
    {
      title: "Start with the confidence interval formula",
      content: `\\[\\bar{X} \\pm z_{\\alpha/2} \\frac{\\sigma}{\\sqrt{n}}\\]`,
      explanation: "This is our standard CI formula for known σ"
    },
    {
      title: "The margin of error E is half the CI width",
      content: `\\[E = z_{\\alpha/2} \\frac{\\sigma}{\\sqrt{n}}\\]`,
      explanation: "Choose the interval half-width before sampling"
    },
    {
      title: "Solve for n by rearranging",
      content: `\\[\\sqrt{n} = \\frac{z_{\\alpha/2} \\times \\sigma}{E}\\]`,
      explanation: "Multiply both sides by √n, divide by E"
    },
    {
      title: "Square both sides to get n",
      content: `\\[n = \\left(\\frac{z_{\\alpha/2} \\times \\sigma}{E}\\right)^2\\]`,
      explanation: "This is our sample size formula!"
    }
  ];
  
  return (
    <VisualizationSection className="bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-lg p-6 border border-blue-700/50">
      <div ref={contentRef}>
        <h3 className={`${typography.h2} mb-4`}>
          Why Does the Formula Work?
        </h3>
        
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Key Insight Card */}
          <div className="bg-neutral-900/50 rounded-lg p-4 border border-neutral-700/50">
            <h4 className={`${typography.h3} mb-3`}>Key Insight</h4>
            <p className="text-sm text-neutral-300 mb-3">
              The margin of error E is the planned half-width of the confidence interval for the population mean.
              <span className="text-yellow-400 font-semibold"> Think of it as the "plus-or-minus" in an interval estimate.</span>
            </p>
            <div className="bg-purple-900/20 rounded p-3 text-center">
              <p className="text-sm text-purple-300">If we want E = 2 with 95% confidence:</p>
              <p className="text-xs text-neutral-400 mt-1">
                Under these assumptions, if we repeatedly take independent samples and build intervals using this method,
                about 95% of those intervals cover the fixed population mean.
              </p>
              <p className="text-xs text-neutral-400 mt-1">A particular interval can miss the mean.</p>
              <p className="text-xs text-yellow-400 mt-2 italic">
                Smaller E = More precision = Larger sample needed
              </p>
            </div>
          </div>
          
          {/* CLT Connection Card */}
          <div className="bg-neutral-900/50 rounded-lg p-4 border border-neutral-700/50">
            <h4 className={`${typography.h3} mb-3`}>Central Limit Theorem Connection</h4>
            <p className="text-sm text-neutral-300 mb-3">
              For a normal population, <span dangerouslySetInnerHTML={{ __html: `\\(\\bar{X} \\sim N(\\mu, \\sigma^2/n)\\)` }} /> exactly. For independent observations from the same population with finite variance, the CLT gives this normal approximation as n grows.
            </p>
            <p className="text-sm text-neutral-300">
              As n increases:
            </p>
            <ul className="text-sm text-neutral-400 mt-2 space-y-1">
              <li>• Standard error decreases: <span dangerouslySetInnerHTML={{ __html: `\\(\\sigma/\\sqrt{n} \\downarrow\\)` }} /></li>
              <li>• Confidence interval narrows</li>
              <li>• Estimates become more precise</li>
            </ul>
          </div>
        </div>
        
        {/* Interactive Derivation */}
        <div className="mt-6">
          <button
            onClick={() => setShowDerivation(!showDerivation)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white font-medium transition-all"
          >
            {showDerivation ? 'Hide' : 'Show'} Step-by-Step Derivation
          </button>
          
          <div>
            {showDerivation && (
              <div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4"
              >
                <div className="bg-neutral-800/50 rounded-lg p-6">
                  <div className="flex flex-wrap gap-3 justify-between items-center mb-4">
                    <h5 className="font-semibold text-purple-400">Derivation Steps</h5>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                        className="px-3 py-1 bg-neutral-700 hover:bg-neutral-600 rounded text-sm"
                        disabled={currentStep === 0}
                      >
                        Previous
                      </button>
                      <span className="px-3 py-1 text-sm">
                        Step {currentStep + 1} of {derivationSteps.length}
                      </span>
                      <button
                        onClick={() => setCurrentStep(Math.min(derivationSteps.length - 1, currentStep + 1))}
                        className="px-3 py-1 bg-neutral-700 hover:bg-neutral-600 rounded text-sm"
                        disabled={currentStep === derivationSteps.length - 1}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  
                  <div
                    key={currentStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-4"
                  >
                    <h6 className="font-medium text-white">
                      {derivationSteps[currentStep].title}
                    </h6>
                    <FormulaScroll className="text-2xl text-center text-purple-300 py-4 bg-neutral-900/50 rounded" label="Sample size derivation equation">
                      <span dangerouslySetInnerHTML={{ 
                        __html: derivationSteps[currentStep].content 
                      }} />
                    </FormulaScroll>
                    <p className="text-sm text-neutral-400">
                      {derivationSteps[currentStep].explanation}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </VisualizationSection>
  );
});

// Visual Exploration Component
export const VisualExploration = React.memo(function VisualExploration({ onComplete }) {
  const reducedMotion = useReducedMotion();
  const [activeRelationship, setActiveRelationship] = useState('n-E');
  const svgRef = useRef(null);
  const chartWidth = useChartWidth(svgRef);
  const exploredRelationships = useRef(new Set());
  const completionReported = useRef(false);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  
  const relationships = {
    'n-E': {
      title: 'Sample Size vs. Margin of Error',
      description: 'Smaller margins require larger samples',
      formula: 'n ∝ 1/E²',
      color: '#3b82f6',
      xLabel: 'Margin of Error (E)',
      yLabel: 'Sample Size (n)'
    },
    'n-sigma': {
      title: 'Sample Size vs. Population Variability',
      description: 'More variable populations need larger samples',
      formula: 'n ∝ σ²',
      color: '#14b8a6',  // Chapter 7 teal
      xLabel: 'Standard Deviation (σ)',
      yLabel: 'Sample Size (n)'
    },
    'n-confidence': {
      title: 'Sample Size vs. Confidence Level',
      description: 'Higher confidence requires larger samples',
      formula: 'n ∝ z²',
      color: '#10b981',
      xLabel: 'Confidence Level (%)',
      yLabel: 'Sample Size (n)'
    }
  };
  
  // Calculate z-value based on confidence
  const getZ = (confidence) => jStat.normal.inv((1 + confidence / 100) / 2, 0, 1);
  
  useEffect(() => {
    if (!svgRef.current || chartWidth <= 0) return;
    
    const svg = d3.select(svgRef.current);
    const width = chartWidth;
    const height = 450;
    const compact = width < 500;
    const margin = { top: 60, right: compact ? 12 : 120, bottom: 90, left: compact ? 52 : 100 };
    const plotWidth = width - margin.left - margin.right;
    svg.attr('viewBox', `0 0 ${width} ${height}`);
    
    // Clear previous
    svg.selectAll("*").remove();
    
    // Add gradient definitions
    const defs = svg.append("defs");
    const gradient = defs.append("linearGradient")
      .attr("id", `gradient-${activeRelationship}`)
      .attr("gradientUnits", "userSpaceOnUse");
    
    gradient.append("stop")
      .attr("offset", "0%")
      .attr("stop-color", relationships[activeRelationship].color)
      .attr("stop-opacity", 0.8);
    
    gradient.append("stop")
      .attr("offset", "100%")
      .attr("stop-color", relationships[activeRelationship].color)
      .attr("stop-opacity", 0.3);
    
    // Scales and data based on relationship
    let xScale, yScale, data;
    
    if (activeRelationship === 'n-E') {
      // n vs E (inverse square relationship)
      // Adjust x-axis to more practical margin of error values (1% to 5%)
      xScale = d3.scaleLinear()
        .domain([1, 5])
        .range([margin.left, width - margin.right]);
      
      // Calculate max sample size for the minimum margin of error to set proper y-axis scale
      const maxSampleSize = Math.pow((1.96 * 15) / 1, 2); // ~864 when E = 1
      
      yScale = d3.scaleLinear()
        .domain([0, Math.ceil(maxSampleSize * 1.1)]) // Add 10% padding
        .range([height - margin.bottom, margin.top]);
      
      // Generate curve: n = (1.96 * 15 / E)²
      // Start from E = 1 instead of 0.5 for more practical values
      data = d3.range(1, 5.1, 0.1).map(E => ({
        x: E,
        y: Math.pow((1.96 * 15) / E, 2)
      }));
    } else if (activeRelationship === 'n-sigma') {
      // n vs σ
      xScale = d3.scaleLinear()
        .domain([5, 30])
        .range([margin.left, width - margin.right]);
      
      yScale = d3.scaleLinear()
        .domain([0, 1000])
        .range([height - margin.bottom, margin.top]);
      
      // Generate curve: n = (1.96 * σ / 2)²
      data = d3.range(5, 30.5, 0.5).map(sigma => ({
        x: sigma,
        y: Math.pow((1.96 * sigma) / 2, 2)
      }));
    } else {
      // n vs confidence
      xScale = d3.scaleLinear()
        .domain([90, 99])
        .range([margin.left, width - margin.right]);
      
      yScale = d3.scaleLinear()
        .domain([0, 1000])
        .range([height - margin.bottom, margin.top]);
      
      // Generate curve for different confidence levels
      data = [90, 92, 94, 95, 96, 97, 98, 99].map(conf => ({
        x: conf,
        y: Math.pow((getZ(conf) * 15) / 2, 2)
      }));
    }
    
    // Create main group
    const g = svg.append("g").attr('class', 'relationship-plot');
    
    // Add clip path to prevent overflow
    const clipPath = defs.append("clipPath")
      .attr("id", "chart-area-clip");
    
    clipPath.append("rect")
      .attr("x", margin.left - 5)
      .attr("y", margin.top - 5)
      .attr("width", plotWidth + 10)
      .attr("height", height - margin.top - margin.bottom + 10);
    
    // Draw axes with grid lines
    const xAxis = g.append("g")
      .attr('class', 'x-axis')
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(xScale).ticks(Math.max(2, Math.floor(plotWidth / 65))).tickSize(-height + margin.top + margin.bottom).tickPadding(10));
    
    xAxis.selectAll("text")
      .attr("fill", "#f3f4f6");
    
    xAxis.selectAll(".tick line")
      .attr("stroke", "#374151")
      .attr("stroke-opacity", 0.2);
    
    addChartLabel(xAxis, relationships[activeRelationship].xLabel, width, compact);
    
    const yAxis = g.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(yScale).ticks(6).tickSize(-plotWidth).tickPadding(10));
    
    yAxis.selectAll("text")
      .attr("fill", "#f3f4f6");
    
    yAxis.selectAll(".tick line")
      .attr("stroke", "#374151")
      .attr("stroke-opacity", 0.2);
    
    yAxis.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", compact ? -38 : -70)
      .attr("x", -height / 2)
      .attr("fill", "white")
      .style("text-anchor", "middle")
      .style("font-size", compact ? "12px" : "14px")
      .text(relationships[activeRelationship].yLabel);
    
    // Draw relationship curve with animation
    const line = d3.line()
      .x(d => xScale(d.x))
      .y(d => yScale(d.y))
      .curve(d3.curveBasis);
    
    const path = g.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", relationships[activeRelationship].color)
      .attr("stroke-width", 3)
      .attr("d", line)
      .attr("clip-path", "url(#chart-area-clip)");
    
    if (!reducedMotion) {
      const totalLength = path.node().getTotalLength();
      path
        .attr('stroke-dasharray', totalLength)
        .attr('stroke-dashoffset', totalLength)
        .transition()
        .duration(400)
        .attr('stroke-dashoffset', 0);
    }
    
    // Add data points with clipping
    const pointsGroup = g.append("g")
      .attr("clip-path", "url(#chart-area-clip)");
    
    pointsGroup.selectAll("circle")
      .data(data)
      .enter()
      .append("circle")
      .attr("r", 4)
      .attr("cx", d => xScale(d.x))
      .attr("cy", d => yScale(d.y))
      .attr("fill", relationships[activeRelationship].color)
      .attr("stroke", "#f3f4f6")
      .attr("stroke-width", 1)
      .attr("opacity", 0.8);
    
    // Add interactive hover effects
    const focus = g.append("g")
      .attr("opacity", 0);
    
    focus.append("circle")
      .attr("r", 6)
      .attr("fill", relationships[activeRelationship].color)
      .attr("stroke", "white")
      .attr("stroke-width", 2);
    
    const tooltip = focus.append("g").attr('class', 'hover-tooltip');
    
    tooltip.append("rect")
      .attr("x", -50)
      .attr("y", -35)
      .attr("width", 100)
      .attr("height", 30)
      .attr("fill", "rgba(0,0,0,0.9)")
      .attr("rx", 5);
    
    tooltip.append("text")
      .attr("text-anchor", "middle")
      .attr("y", -20)
      .attr("fill", "white")
      .attr("font-size", "12px")
      .attr("class", "font-mono");
    
    tooltip.append("text")
      .attr("text-anchor", "middle")
      .attr("y", -8)
      .attr("fill", relationships[activeRelationship].color)
      .attr("font-size", "10px");
    
    // Create invisible overlay for mouse tracking
    g.append("rect")
      .attr("width", width - margin.left - margin.right)
      .attr("height", height - margin.top - margin.bottom)
      .attr("x", margin.left)
      .attr("y", margin.top)
      .attr("fill", "transparent")
      .on("mousemove", mousemove)
      .on("mouseout", () => {
        focus.attr("opacity", 0);
        setHoveredPoint(null);
      });
    
    function mousemove(event) {
      const [mouseX] = d3.pointer(event);
      // Fix: don't add margin.left when inverting - mouseX is already relative to the SVG
      let x = xScale.invert(mouseX);
      
      // Clamp x to the domain bounds for each relationship type
      if (activeRelationship === 'n-E') {
        x = Math.max(1, Math.min(5, x)); // Domain: [1, 5]
      } else if (activeRelationship === 'n-sigma') {
        x = Math.max(5, Math.min(30, x)); // Domain: [5, 30]
      } else {
        x = Math.max(90, Math.min(99, x)); // Domain: [90, 99]
      }
      
      let y;
      if (activeRelationship === 'n-E') {
        y = Math.pow((1.96 * 15) / x, 2);
      } else if (activeRelationship === 'n-sigma') {
        y = Math.pow((1.96 * x) / 2, 2);
      } else {
        y = Math.pow((getZ(x) * 15) / 2, 2);
      }
      
      // Get the actual y-axis domain max from the current scale
      const yDomainMax = yScale.domain()[1];
      
      // Only show hover if y is within the valid range
      if (y > 0 && y <= yDomainMax) {
        focus.attr("opacity", 1)
          .attr("transform", `translate(${xScale(x)},${yScale(y)})`);
        const tooltipX = Math.max(54, Math.min(width - 54, xScale(x))) - xScale(x);
        tooltip.attr('transform', `translate(${tooltipX},${yScale(y) < 40 ? 45 : 0})`);
        
        focus.select("text:first-of-type")
          .text(`Required n = ${Math.ceil(y)}`);
        
        focus.select("text:last-of-type")
          .text(`${activeRelationship === 'n-confidence' ? 'Confidence (%)' : relationships[activeRelationship].xLabel.split(' ')[0]} = ${x.toFixed(1)}`);
        
        setHoveredPoint({ x, y });
      } else {
        // Hide the hover if outside bounds
        focus.attr("opacity", 0);
        setHoveredPoint(null);
      }
    }
    
    return () => { svg.selectAll('*').interrupt(); svg.selectAll('*').remove(); };
  }, [activeRelationship, chartWidth, reducedMotion]);
  
  const selectRelationship = (relationship) => {
    setActiveRelationship(relationship);
    exploredRelationships.current.add(relationship);
    if (exploredRelationships.current.size === 3 && !completionReported.current) {
      completionReported.current = true;
      onComplete?.('visual-exploration');
    }
  };
  
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-white mb-2">
          How Sample Size Depends on Your Requirements
        </h3>
        <p className="text-neutral-400">
          Explore the fundamental relationships that drive sample size
        </p>
      </div>
      
      {/* Relationship Selector */}
      <div className="flex flex-wrap gap-3 justify-center">
        {Object.entries(relationships).map(([key, rel]) => (
          <button
            key={key}
            onClick={() => selectRelationship(key)}
            aria-pressed={activeRelationship === key}
            className={`max-w-full px-4 sm:px-6 py-3 rounded-lg font-medium transition-all ${
              activeRelationship === key
                ? 'text-white shadow-lg'
                : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
            }`}
            style={{
              backgroundColor: activeRelationship === key ? rel.color : undefined
            }}
          >
            {rel.title.split(' vs. ')[1]}
          </button>
        ))}
      </div>
      
      {/* Visualization */}
      <div className="min-w-0 rounded-xl p-2 sm:p-6">
        <div className="flex flex-wrap gap-4 justify-between items-start mb-6">
          <div className="min-w-0">
            <h4 className="text-lg font-semibold text-white">
              {relationships[activeRelationship].title}
            </h4>
            <p className="text-sm text-neutral-400 mt-1">
              {relationships[activeRelationship].description}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-neutral-400">Relationship</p>
            <p className="font-mono text-lg" style={{ 
              color: relationships[activeRelationship].color 
            }}>
              {relationships[activeRelationship].formula}
            </p>
          </div>
        </div>
        
        <GraphContainer height="450px" className="min-w-0 !p-0 sm:!p-4">
          <svg ref={svgRef} width="100%" height="100%" role="img" aria-label="Sample size relationship chart" />
        </GraphContainer>
        
        <p className="mt-3 text-xs text-neutral-400">The curve shows the sample size before rounding; required observation counts are rounded up.</p>

        {/* Key Insights */}
        <div 
          className="mt-4 p-4 bg-neutral-900/50 rounded-lg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          {activeRelationship === 'n-E' && (
            <div className="space-y-2 text-sm">
              <p className="flex items-start gap-2">
                <span className="text-blue-400">•</span>
                <span>Halving the margin of error quadruples the sample size</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-blue-400">•</span>
                <span>E = 2 → n ≈ 217, but E = 1 → n ≈ 865</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-blue-400">•</span>
                <span>Diminishing returns: precision gets expensive!</span>
              </p>
            </div>
          )}
          {activeRelationship === 'n-sigma' && (
            <div className="space-y-2 text-sm">
              <p className="flex items-start gap-2">
                <span className="text-purple-400">•</span>
                <span>Doubling σ quadruples the required sample size</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-purple-400">•</span>
                <span>More homogeneous populations are easier to study</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-purple-400">•</span>
                <span>Consider stratification for highly variable populations</span>
              </p>
            </div>
          )}
          {activeRelationship === 'n-confidence' && (
            <div className="space-y-2 text-sm">
              <p className="flex items-start gap-2">
                <span className="text-emerald-400">•</span>
                <span>90% → 95% confidence: n increases by about 42%</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-emerald-400">•</span>
                <span>95% → 99% confidence: n increases by about 73%</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-emerald-400">•</span>
                <span>These comparisons hold σ and E fixed, before rounding n up.</span>
              </p>
            </div>
          )}
        </div>
        
        {/* Current hover information */}
        {hoveredPoint && (
          <div
            className="mt-4 p-3 bg-neutral-900 rounded-lg text-sm"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-neutral-400">
              At this point: Required sample size n = {Math.ceil(hoveredPoint.y)}
              {activeRelationship === 'n-E' && ` for E = ${hoveredPoint.x.toFixed(1)}`}
              {activeRelationship === 'n-sigma' && ` for σ = ${hoveredPoint.x.toFixed(1)}`}
              {activeRelationship === 'n-confidence' && ` for ${hoveredPoint.x.toFixed(1)}% confidence`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
});

// Quick Reference Card Component
const QuickReferenceCard = React.memo(function QuickReferenceCard() {
  const contentRef = useRef(null);
  const [activeTab, setActiveTab] = useState('z-values');
  
  useMathJax(contentRef, [activeTab]);
  
  return (
    <VisualizationSection className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 rounded-lg p-6 border border-purple-700/50">
      <h3 className={`${typography.h2} mb-4`}>
        Quick Reference Guide
      </h3>
      
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => setActiveTab('z-values')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === 'z-values'
              ? 'bg-purple-600 text-white'
              : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
          }`}
        >
          Common z-values
        </button>
        <button
          onClick={() => setActiveTab('formulas')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === 'formulas'
              ? 'bg-purple-600 text-white'
              : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
          }`}
        >
          Formula Variations
        </button>
        <button
          onClick={() => setActiveTab('checklist')}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === 'checklist'
              ? 'bg-purple-600 text-white'
              : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
          }`}
        >
          Decision Checklist
        </button>
      </div>
      
      <div ref={contentRef}>
        {activeTab === 'z-values' && (
          <div className="bg-neutral-800/50 rounded-lg p-4">
            <h4 className="font-semibold text-white mb-3">Common Critical Values</h4>
            <FormulaScroll label="Common critical values table">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-700">
                  <th className="text-left py-2 text-neutral-400">Confidence Level</th>
                  <th className="text-center py-2 text-neutral-400">α</th>
                  <th className="text-center py-2 text-neutral-400">z<sub>α/2</sub></th>
                  <th className="text-right py-2 text-neutral-400">Memorize?</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                <tr className="border-b border-neutral-800">
                  <td className="py-2">90%</td>
                  <td className="text-center">0.10</td>
                  <td className="text-center text-teal-400">1.645</td>
                  <td className="text-right text-green-400">✓</td>
                </tr>
                <tr className="border-b border-neutral-800">
                  <td className="py-2">95%</td>
                  <td className="text-center">0.05</td>
                  <td className="text-center text-teal-400">1.960</td>
                  <td className="text-right text-green-400">✓✓</td>
                </tr>
                <tr className="border-b border-neutral-800">
                  <td className="py-2">98%</td>
                  <td className="text-center">0.02</td>
                  <td className="text-center text-teal-400">2.326</td>
                  <td className="text-right">-</td>
                </tr>
                <tr>
                  <td className="py-2">99%</td>
                  <td className="text-center">0.01</td>
                  <td className="text-center text-teal-400">2.576</td>
                  <td className="text-right text-green-400">✓</td>
                </tr>
              </tbody>
            </table>
            </FormulaScroll>
            <p className="text-xs text-neutral-500 mt-3">
              Tip: Remember 1.96 ≈ 2 for quick estimates
            </p>
          </div>
        )}
        
        {activeTab === 'formulas' && (
          <div className="space-y-4">
            <div className="bg-neutral-800/50 rounded-lg p-4">
              <h5 className="font-semibold text-white mb-2">For Population Mean (σ known)</h5>
              <FormulaScroll className="text-center text-teal-300 py-2" label="Sample size for a population mean">
                <span dangerouslySetInnerHTML={{ 
                  __html: `\\[n = \\left(\\frac{z_{\\alpha/2} \\times \\sigma}{E}\\right)^2\\]` 
                }} />
              </FormulaScroll>
            </div>
            
            <div className="bg-neutral-800/50 rounded-lg p-4">
              <h5 className="font-semibold text-white mb-2">For Population Proportion</h5>
              <FormulaScroll className="text-center text-teal-300 py-2" label="Sample size for a population proportion">
                <span dangerouslySetInnerHTML={{ 
                  __html: `\\[n = \\left(\\frac{z_{\\alpha/2}}{E}\\right)^2 \\times p(1-p)\\]` 
                }} />
              </FormulaScroll>
              <p className="text-xs text-neutral-500 mt-2">
                Use p = 0.5 if unknown (conservative approach)
              </p>
            </div>
            
            <div className="bg-neutral-800/50 rounded-lg p-4">
              <h5 className="font-semibold text-white mb-2">Finite Population Correction</h5>
              <FormulaScroll className="text-center text-teal-300 py-2" label="Finite population correction formula">
                <span dangerouslySetInnerHTML={{ 
                  __html: `\\[n_{\\text{adjusted}} = \\frac{n}{1 + \\frac{n-1}{N}}\\]` 
                }} />
              </FormulaScroll>
              <p className="text-xs text-neutral-500 mt-2">
                Use when n/N {'>'} 0.05
              </p>
            </div>
          </div>
        )}
        
        {activeTab === 'checklist' && (
          <div className="bg-neutral-800/50 rounded-lg p-4">
            <h4 className="font-semibold text-white mb-3">Sample Size Decision Flowchart</h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center flex-shrink-0">1</div>
                <div>
                  <p className="font-medium text-white">Identify the parameter</p>
                  <p className="text-neutral-400">Mean? Proportion? Difference?</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center flex-shrink-0">2</div>
                <div>
                  <p className="font-medium text-white">Is σ known?</p>
                  <p className="text-neutral-400">Yes → Use z | No → Use t (need pilot study)</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center flex-shrink-0">3</div>
                <div>
                  <p className="font-medium text-white">Set requirements</p>
                  <p className="text-neutral-400">E (precision), confidence level, σ estimate</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center flex-shrink-0">4</div>
                <div>
                  <p className="font-medium text-white">Calculate n</p>
                  <p className="text-neutral-400">ALWAYS round UP!</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center flex-shrink-0">5</div>
                <div>
                  <p className="font-medium text-white">Check feasibility</p>
                  <p className="text-neutral-400">Budget? Time? Account for the expected proportion of lost observations</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </VisualizationSection>
  );
});

// Interactive Formula Builder Component
const InteractiveFormulaBuilder = React.memo(function InteractiveFormulaBuilder({ onComplete }) {
  const contentRef = useRef(null);
  const [selectedParts, setSelectedParts] = useState({
    numerator: false,
    denominator: false,
    squared: false
  });
  const [understanding, setUnderstanding] = useState({
    z: false,
    sigma: false,
    E: false,
    squared: false
  });
  
  useMathJax(contentRef, [selectedParts]);
  
  const allUnderstood = Object.values(understanding).every(v => v);
  
  useEffect(() => {
    if (allUnderstood && onComplete) {
      onComplete('formula-builder');
    }
  }, [allUnderstood, onComplete]);
  
  return (
    <VisualizationSection className="bg-gradient-to-br from-purple-900/20 to-pink-900/20 rounded-lg p-6 border border-purple-700/50">
      <div ref={contentRef}>
        <h3 className="text-xl font-bold text-purple-400 mb-6">
          Build the Formula Step by Step
        </h3>
        
        <div className="text-center mb-8">
          <p className="text-neutral-300 mb-4">
            Select each part to explore why it's in the formula
          </p>
          
          {/* Interactive Formula Display */}
          <FormulaScroll label="Interactive sample size formula">
          <div className="text-4xl font-mono inline-flex items-center gap-2 py-2">
            <span className="text-neutral-500">n =</span>
            
            {/* Opening parenthesis */}
            <button
              type="button"
              aria-pressed={selectedParts.squared}
              aria-label="Explain the squared expression"
              className={`min-h-11 min-w-11 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer transition-all hover:scale-125 hover:text-white active:scale-90 transform ${
                selectedParts.squared ? 'text-purple-400' : 'text-neutral-500'
              }`}
              onClick={() => setSelectedParts({...selectedParts, squared: !selectedParts.squared})}
            >
              (
            </button>
            
            {/* Fraction */}
            <div className="inline-flex flex-col items-center">
              {/* Numerator */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={selectedParts.numerator}
                  aria-label="Critical value z"
                  className={`min-h-11 min-w-11 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer transition-all hover:scale-125 hover:text-white active:scale-90 transform ${
                    understanding.z ? 'text-green-400' : 
                    selectedParts.numerator ? 'text-blue-400' : 'text-neutral-400'
                  }`}
                  onClick={() => {
                    setSelectedParts({...selectedParts, numerator: !selectedParts.numerator});
                    setUnderstanding({...understanding, z: true});
                  }}
                >
                  z
                </button>
                <button
                  type="button"
                  aria-pressed={selectedParts.numerator}
                  aria-label="Tail probability alpha over two"
                  className={`min-h-11 min-w-11 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer transition-all hover:scale-125 hover:text-white active:scale-90 transform text-xs ${
                    understanding.z ? 'text-green-400' : 
                    selectedParts.numerator ? 'text-blue-400' : 'text-neutral-400'
                  }`}
                  onClick={() => {
                    setSelectedParts({...selectedParts, numerator: !selectedParts.numerator});
                    setUnderstanding({...understanding, z: true});
                  }}
                >
                  α/2
                </button>
                <span className="text-neutral-400">×</span>
                <button
                  type="button"
                  aria-pressed={selectedParts.numerator}
                  aria-label="Population standard deviation sigma"
                  className={`min-h-11 min-w-11 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer transition-all hover:scale-125 hover:text-white active:scale-90 transform ${
                    understanding.sigma ? 'text-green-400' : 
                    selectedParts.numerator ? 'text-blue-400' : 'text-neutral-400'
                  }`}
                  onClick={() => {
                    setSelectedParts({...selectedParts, numerator: !selectedParts.numerator});
                    setUnderstanding({...understanding, sigma: true});
                  }}
                >
                  σ
                </button>
              </div>
              
              {/* Fraction bar */}
              <div className="w-full h-0.5 bg-neutral-500 my-1"></div>
              
              {/* Denominator */}
              <div>
                <button
                  type="button"
                  aria-pressed={selectedParts.denominator}
                  aria-label="Margin of error E"
                  className={`min-h-11 min-w-11 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer transition-all hover:scale-125 hover:text-white active:scale-90 transform ${
                    understanding.E ? 'text-green-400' : 
                    selectedParts.denominator ? 'text-yellow-400' : 'text-neutral-400'
                  }`}
                  onClick={() => {
                    setSelectedParts({...selectedParts, denominator: !selectedParts.denominator});
                    setUnderstanding({...understanding, E: true});
                  }}
                >
                  E
                </button>
              </div>
            </div>
            
            {/* Closing parenthesis and square */}
            <button
              type="button"
              aria-pressed={selectedParts.squared}
              aria-label="Why squared"
              className={`min-h-11 min-w-11 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400 cursor-pointer transition-all hover:scale-125 hover:text-white active:scale-90 transform ${
                selectedParts.squared ? 'text-purple-400' : 'text-neutral-500'
              }`}
              onClick={() => {
                setSelectedParts({...selectedParts, squared: !selectedParts.squared});
                setUnderstanding({...understanding, squared: true});
              }}
            >
              )²
            </button>
          </div>
          </FormulaScroll>
        </div>
        
        {/* Explanations */}
        <div>
          {selectedParts.numerator && (
            <div
              key="numerator"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-blue-900/20 rounded-lg p-4 mb-4 border border-blue-500/30"
            >
              <h5 className="font-semibold text-blue-400 mb-2">Why z × σ?</h5>
              <p className="text-sm text-neutral-300">
                The critical value z sets the interval method's coverage. For 95% coverage under the normal
                model, z ≈ 1.96. The half-width is zσ/√n. Before rounding, zσ/E = √n.
                A larger z or σ requires a larger sample for the same E.
              </p>
              <FormulaScroll className="mt-3 text-center" label="Margin and standard error formula">
                <span dangerouslySetInnerHTML={{ 
                  __html: `\\[\\text{Margin} = z_{\\alpha/2} \\times \\text{Standard Error} = \\frac{z_{\\alpha/2}\\sigma}{\\sqrt{n}}\\]`
                }} />
              </FormulaScroll>
            </div>
          )}
          
          {selectedParts.denominator && (
            <div
              key="denominator"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-yellow-900/20 rounded-lg p-4 mb-4 border border-yellow-500/30"
            >
              <h5 className="font-semibold text-yellow-400 mb-2">Why divide by E?</h5>
              <p className="text-sm text-neutral-300">
                E is the target half-width of the confidence interval for the population mean.
                A smaller E means a narrower interval and requires a larger sample under the same assumptions.
              </p>
              <p className="text-xs text-neutral-300 mt-2">
                E = 1 targets a half-width of 1 unit; E = 0.1 targets a half-width of 0.1 units.
                Coverage describes repeated sampling, and a particular interval can miss the fixed mean.
              </p>
            </div>
          )}
          
          {selectedParts.squared && (
            <div
              key="squared"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-purple-900/20 rounded-lg p-4 mb-4 border border-purple-500/30"
            >
              <h5 className="font-semibold text-purple-400 mb-2">Why squared?</h5>
              <p className="text-sm text-neutral-300">
                Remember that standard error = σ/√n. When we solve for n, we need to square both sides 
                to eliminate the square root. This creates the quadratic relationship: halving the error 
                quadruples the sample size!
              </p>
              <FormulaScroll className="mt-3 text-center text-sm" label="Solving for sample size">
                <span dangerouslySetInnerHTML={{ 
                  __html: `\\[E = \\frac{z \\times \\sigma}{\\sqrt{n}} \\Rightarrow \\sqrt{n} = \\frac{z \\times \\sigma}{E} \\Rightarrow n = \\left(\\frac{z \\times \\sigma}{E}\\right)^2\\]` 
                }} />
              </FormulaScroll>
            </div>
          )}
        </div>
        
        {/* Formula Exploration */}
        <div className="mt-6 bg-neutral-800/50 rounded-lg p-4">
          <h5 className="font-semibold text-white mb-3">Formula parts explored</h5>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(understanding).map(([key, understood]) => (
              <div 
                key={key}
                className={`p-3 rounded-lg text-center transition-all ${
                  understood 
                    ? 'bg-green-900/30 border border-green-500/50' 
                    : 'bg-neutral-700/50 border border-neutral-600'
                }`}
              >
                <p className="text-sm font-medium">
                  {key === 'z' && 'Critical Value (z)'}
                  {key === 'sigma' && 'Std Dev (σ)'}
                  {key === 'E' && 'Margin of Error (E)'}
                  {key === 'squared' && 'Why Squared'}
                </p>
                {understood && <Check className="w-4 h-4 text-green-400 mx-auto mt-1" />}
              </div>
            ))}
          </div>
          
          {allUnderstood && (
            <p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center text-green-400 mt-4 font-medium"
            >
              You have explored all parts. Try a calculation next.
            </p>
          )}
        </div>
        
        {/* Quick tip */}
        <div className="mt-4 p-3 bg-purple-900/10 rounded-lg border border-purple-700/30">
          <p className="text-sm text-purple-300">
            <strong>Exam Tip:</strong> Remember this as "confidence × variability ÷ precision, all squared"
          </p>
        </div>
      </div>
    </VisualizationSection>
  );
});

// Exam Practice Problems Component
const ExamPracticeProblems = React.memo(function ExamPracticeProblems({ onComplete }) {
  const contentRef = useRef(null);
  const [selectedProblem, setSelectedProblem] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const answerId = useId();
  
  useMathJax(contentRef, [selectedProblem, showSolution]);
  
  const problems = [
    {
      id: 1,
      title: "Quality Control Problem",
      question: "A manufacturer wants to estimate the mean weight of gear wheels with a margin of error of 0.5 grams at 95% confidence. From past data, σ = 2.3 grams. What sample size is needed?",
      answer: 82,
      solution: {
        steps: [
          "Given: E = 0.5, σ = 2.3, confidence = 95%",
          "For 95% confidence: z₀.₀₂₅ = 1.96",
          "n = (z × σ / E)² = (1.96 × 2.3 / 0.5)²",
          "n = (9.016)² = 81.29",
          "Round up: n = 82"
        ],
        trap: "Always round UP for sample size!"
      }
    },
    {
      id: 2,
      title: "Clinical Trial Problem",
      question: "A researcher wants to estimate mean blood pressure with a margin of error of 2 mmHg at 99% confidence. Assume independent normal observations with known σ = 8 mmHg. Find the required sample size.",
      answer: 107,
      solution: {
        steps: [
          "Given: E = 2, σ = 8, confidence = 99%",
          "For 99% confidence: z₀.₀₀₅ = 2.576",
          "n = (2.576 × 8 / 2)²",
          "n = (10.304)² = 106.17",
          "Round up: n = 107"
        ],
        trap: "For 99% confidence, use z ≈ 2.576 (about 2.58); 1.96 corresponds to 95%. Round the sample size up."
      }
    },
    {
      id: 3,
      title: "Budget Constraint Problem",
      question: "You have budget for n = 100 subjects. With σ = 15 and 95% confidence, what margin of error can you achieve?",
      answer: 2.94,
      solution: {
        steps: [
          "Rearrange formula to solve for E",
          "E = z × σ / √n",
          "E = 1.96 × 15 / √100",
          "E = 29.4 / 10 = 2.94",
          "You can achieve ±2.94 margin of error"
        ],
        trap: "This is a 'reverse' problem - solve for E, not n"
      }
    }
  ];
  
  const currentProblem = problems[selectedProblem];
  
  const checkAnswer = () => {
    const userNum = Number(userAnswer);
    const integerAnswer = selectedProblem < 2;
    const correct = userAnswer.trim() !== '' && Number.isFinite(userNum) && (integerAnswer
      ? Number.isSafeInteger(userNum) && userNum === currentProblem.answer
      : Math.abs(userNum - currentProblem.answer) < 0.01);
    setFeedback({
      correct,
      message: correct 
        ? "Correct! Well done." 
        : `Not quite. The answer is ${currentProblem.answer}. ${currentProblem.solution.trap}`
    });
    if (correct && onComplete) {
      onComplete('exam-practice');
    }
  };
  
  return (
    <VisualizationSection>
      <h3 className="text-xl font-bold text-purple-400 mb-6">
        Exam-Style Practice Problems
      </h3>
      
      {/* Problem Selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {problems.map((prob, idx) => (
          <button
            key={prob.id}
            onClick={() => {
              setSelectedProblem(idx);
              setShowSolution(false);
              setUserAnswer('');
              setFeedback(null);
            }}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              selectedProblem === idx
                ? 'bg-purple-600 text-white'
                : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
            }`}
          >
            Problem {prob.id}
          </button>
        ))}
      </div>
      
      <div ref={contentRef} className="space-y-6">
        {/* Problem Statement */}
        <div className="bg-neutral-800/50 rounded-lg p-6">
          <h4 className="font-semibold text-white mb-3">
            {currentProblem.title}
          </h4>
          <p className="text-neutral-300 mb-4">
            {currentProblem.question}
          </p>
          
          {/* Answer Input */}
          <div className="flex flex-wrap gap-3 items-end">
            <div className="min-w-0 basis-full sm:basis-auto flex-1">
              <label htmlFor={answerId} className="block text-sm text-neutral-400 mb-2">
                Your Answer:
              </label>
              <input
                id={answerId}
                type="number"
                value={userAnswer}
                onChange={(e) => {
                  setUserAnswer(e.target.value);
                  setFeedback(null);
                }}
                className="w-full px-4 py-2 bg-neutral-700 rounded-lg text-white font-mono"
                placeholder="Enter your answer"
                step={selectedProblem < 2 ? '1' : '0.01'}
              />
            </div>
            <button
              onClick={checkAnswer}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white font-medium"
              disabled={!userAnswer}
            >
              Check Answer
            </button>
            <button
              onClick={() => setShowSolution(!showSolution)}
              className="px-4 py-2 bg-neutral-700 hover:bg-neutral-600 rounded-lg text-white"
            >
              {showSolution ? 'Hide' : 'Show'} Solution
            </button>
          </div>
          
          {/* Feedback */}
          {feedback && (
            <div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-4 p-3 rounded-lg ${
                feedback.correct
                  ? 'bg-green-900/30 border border-green-500/50 text-green-400'
                  : 'bg-red-900/30 border border-red-500/50 text-red-400'
              }`}
            >
              {feedback.message}
            </div>
          )}
        </div>
        
        {/* Solution */}
        <div>
          {showSolution && (
            <div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-purple-900/20 rounded-lg p-6 border border-purple-500/30"
            >
              <h5 className="font-semibold text-purple-400 mb-4">
                Step-by-Step Solution
              </h5>
              <div className="space-y-2">
                {currentProblem.solution.steps.map((step, idx) => (
                  <div
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex gap-3"
                  >
                    <span className="text-purple-400 font-mono">{idx + 1}.</span>
                    <span className="text-neutral-300 font-mono text-sm">{step}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 p-3 bg-yellow-900/20 rounded border border-yellow-600/30">
                <p className="text-sm text-yellow-400">
                  <strong>Common Trap:</strong> {currentProblem.solution.trap}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </VisualizationSection>
  );
});

// Sample Size Calculator Component
const SampleSizeCalculator = React.memo(function SampleSizeCalculator({ onComplete, onSaveCalculation }) {
  const controlId = useId();
  const [mode, setMode] = useState('calculate'); // calculate, explore
  const [inputs, setInputs] = useState({
    sigma: 15,
    E: 2,
    confidence: 95
  });
  
  const [showDerivation, setShowDerivation] = useState(false);
  const [compareExamples, setCompareExamples] = useState(false);
  const [savedResults, setSavedResults] = useState([]);
  const calculationRef = useMathJax([mode, inputs, showDerivation, compareExamples, savedResults]);
  
  // Example cases
  const exampleCases = [
    { id: 1, sigma: 15, E: 2, confidence: 95, n: 217, description: "Standard case" },
    { id: 2, sigma: 3, E: 0.5, confidence: 95, n: 139, description: "Low variability" },
    { id: 3, sigma: 15, E: 2, confidence: 90, n: 153, description: "Lower confidence" },
    { id: 4, sigma: 15, E: 1, confidence: 95, n: 865, description: "High precision" }
  ];
  
  const plan = useMemo(() => planNormalMeanSampleSize(inputs), [inputs]);
  const { n } = plan;
  const calculationError = plan.message;
  const displayedCriticalValue = plan.criticalValue?.toFixed(6);
  const mathNumber = value => {
    const [mantissa, exponent] = String(value).split('e');
    return exponent === undefined ? mantissa : `${mantissa}\\times 10^{${Number(exponent)}}`;
  };
  const displayedUnroundedCount = plan.unroundedN === null ? null
    : plan.unroundedN < 0.005 ? plan.unroundedN.toExponential(3) : plan.unroundedN.toFixed(2);

  // Save calculation
  const handleSaveCalculation = () => {
    if (calculationError) return;
    const newCalc = {
      ...inputs,
      n,
      timestamp: new Date().toISOString(),
      id: Date.now()
    };
    setSavedResults([...savedResults, newCalc]);
    if (onSaveCalculation) {
      onSaveCalculation(newCalc);
    }
    if (onComplete && savedResults.length === 0) {
      onComplete('calculator-used');
    }
  };
  
  return (
    <VisualizationSection>
      <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-white">
          Sample Size Calculator
        </h3>
        <div role="group" aria-label="Calculator view" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={mode === 'calculate'}
            onClick={() => setMode('calculate')}
            className={`min-h-11 px-4 py-2 rounded transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${
              mode === 'calculate' 
                ? 'bg-purple-600 text-white' 
                : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
            }`}
          >
            Calculate
          </button>
          <button
            type="button"
            aria-pressed={mode === 'explore'}
            onClick={() => setMode('explore')}
            className={`min-h-11 px-4 py-2 rounded transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${
              mode === 'explore' 
                ? 'bg-emerald-600 text-white' 
                : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
            }`}
          >
            Explore
          </button>
        </div>
      </div>
      
      {mode === 'calculate' ? (
        <div className="space-y-6">
          {/* Input Controls */}
          <div className="grid md:grid-cols-3 gap-6">
            <ControlGroup label={<span id={`${controlId}-sigma-label`}> Population SD (σ) </span>}>
              <input
                type="number"
                aria-labelledby={`${controlId}-sigma-label`}
                value={inputs.sigma}
                onChange={(e) => setInputs({...inputs, sigma: e.target.value === '' ? '' : Number(e.target.value)})}
                className="w-full px-3 py-2 bg-neutral-700 rounded-lg text-white font-mono"
                min="0.1"
                step="0.1"
              />
              <p className="text-xs text-neutral-500 mt-1">
                Known σ for the exact normal model; a pilot estimate gives a provisional plan.
              </p>
            </ControlGroup>
            
            <ControlGroup label={<span id={`${controlId}-E-label`}> Margin of Error (E) </span>}>
              <input
                type="number"
                aria-labelledby={`${controlId}-E-label`}
                value={inputs.E}
                onChange={(e) => setInputs({...inputs, E: e.target.value === '' ? '' : Number(e.target.value)})}
                className="w-full px-3 py-2 bg-neutral-700 rounded-lg text-white font-mono"
                min="0.1"
                step="0.1"
              />
              <p className="text-xs text-neutral-500 mt-1">
                Desired interval half-width
              </p>
            </ControlGroup>
            
            <ControlGroup label={<span id={`${controlId}-confidence-label`}> Confidence Level </span>}>
              <select
                aria-labelledby={`${controlId}-confidence-label`}
                value={inputs.confidence}
                onChange={(e) => setInputs({...inputs, confidence: Number(e.target.value)})}
                className="w-full px-3 py-2 bg-neutral-700 rounded-lg text-white font-mono"
              >
                <option value={90}>90%</option>
                <option value={95}>95%</option>
                <option value={98}>98%</option>
                <option value={99}>99%</option>
              </select>
              <p className="text-xs text-neutral-500 mt-1">
                Typically 95%
              </p>
            </ControlGroup>
          </div>
          
          {/* Results */}
          <div
            className="bg-gradient-to-br from-purple-900/20 to-neutral-800 
                       rounded-xl p-6 text-center"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            key={n} // Re-animate on change
          >
            <p className="text-sm text-neutral-400 mb-2">Required Sample Size</p>
            {calculationError ? <p role="alert" className="mb-4 text-amber-300">{calculationError}</p> : (
              <p className="text-5xl font-bold text-purple-400 mb-4 font-mono">n = {n}</p>
            )}
            
            <div className="flex flex-wrap gap-3 justify-center">
              <button
                disabled={Boolean(calculationError)}
                onClick={() => setShowDerivation(!showDerivation)}
                className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
              >
                {showDerivation ? 'Hide' : 'Show'} Calculation
              </button>
              <button
                disabled={Boolean(calculationError)}
                onClick={handleSaveCalculation}
                className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Save Result
              </button>
            </div>
            
            <div>
              {showDerivation && !calculationError && (
                <div
                  ref={calculationRef}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 text-left bg-neutral-900/50 rounded-lg p-4"
                >
                  <p className="text-sm mb-3 text-neutral-300">Step-by-step calculation:</p>
                  <p className="mb-3 text-sm leading-relaxed text-neutral-300">
                    Rounded values are shown for readability. The final count uses the full computed
                    critical value and unrounded arithmetic, then rounds up to a whole observation.
                  </p>
                  <FormulaScroll className="space-y-2 font-mono text-sm" label="Sample size calculation steps">
                    <p className="flex items-center gap-2">
                      <span className="text-neutral-500">1.</span>
                      <span>{`\\(z_{\\alpha/2} \\approx ${displayedCriticalValue}\\)`}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="text-neutral-500">2.</span>
                      <span>{'\\(n^* = \\left(\\frac{z_{\\alpha/2}\\sigma}{E}\\right)^2\\)'}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="text-neutral-500">3.</span>
                      <span>{`\\(n^* \\approx \\left(\\frac{${displayedCriticalValue} \\times ${mathNumber(inputs.sigma)}}{${mathNumber(inputs.E)}}\\right)^2\\)`}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="text-neutral-500">4.</span>
                      <span>{'\\(n = \\left\\lceil n^* \\right\\rceil\\)'}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="text-neutral-500">5.</span>
                      <span>{displayedUnroundedCount === null
                        ? 'n* > 0 (too small for the numeric display)'
                        : `n* ≈ ${displayedUnroundedCount}`}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="text-neutral-500">6.</span>
                      <span className="text-purple-400">{`n = ${n} (rounded up)`}</span>
                    </p>
                  </FormulaScroll>
                </div>
              )}
            </div>
          </div>
          
          {/* Compare with Course Examples */}
          <div>
            <button
              onClick={() => setCompareExamples(!compareExamples)}
              className="mb-4 text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              {compareExamples ? 'Hide' : 'Compare with'} Course Examples
            </button>
            
            <div>
              {compareExamples && (
                <div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="grid md:grid-cols-2 gap-4"
                >
                  {exampleCases.map((ex, index) => (
                    <button
                      type="button"
                      key={ex.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="min-h-11 text-left bg-neutral-800 rounded-lg p-4 cursor-pointer
                                 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400
                                 hover:bg-neutral-700 transition-all hover:scale-[1.02]"
                      onClick={() => setInputs({
                        sigma: ex.sigma,
                        E: ex.E,
                        confidence: ex.confidence
                      })}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-sm text-neutral-400">Example {ex.id}: {ex.description}</p>
                          <p className="text-xs mt-1 font-mono">
                            σ = {ex.sigma}, E = {ex.E}, {ex.confidence}% CI
                          </p>
                        </div>
                        <p className="text-xl font-mono text-emerald-400">
                          n = {ex.n}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {/* Saved Results */}
          {savedResults.length > 0 && (
            <div className="mt-6">
              <h4 className="text-sm font-semibold text-neutral-400 mb-3">Saved Calculations</h4>
              <div className="space-y-2">
                {savedResults.map((result, index) => (
                  <div
                    key={result.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-neutral-800/50 rounded p-3 flex flex-wrap gap-2 justify-between items-center"
                  >
                    <span className="text-sm font-mono">
                      σ={result.sigma}, E={result.E}, {result.confidence}% → n={result.n}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {new Date(result.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <ExplorationMode inputs={inputs} plan={plan} />
      )}
    </VisualizationSection>
  );
});

// Exploration Mode Component
const explorationParameters = {
  E: {
    label: 'Margin of Error (E)',
    values: d3.range(5, 51).map(tenths => tenths / 10),
    description: 'With σ and confidence fixed, a wider margin of error allows the same or fewer observations.',
  },
  sigma: {
    label: 'Standard Deviation (σ)',
    values: d3.range(5, 30.5, 0.5),
    description: 'With margin of error and confidence fixed, higher variability requires the same or more observations.',
  },
  confidence: {
    label: 'Confidence Level (%)',
    values: [90, 92, 94, 95, 96, 97, 98, 99],
    description: 'With σ and margin of error fixed, higher confidence requires the same or more observations.',
  },
};

const ExplorationMode = React.memo(function ExplorationMode({ inputs, plan }) {
  const [parameter, setParameter] = useState('E');
  const descriptionId = useId();
  const { label: xLabel, values, description } = explorationParameters[parameter];
  const currentX = inputs[parameter];
  const currentY = plan.n;
  const data = useMemo(() => {
    if (plan.message) return [];
    return values.map(x => ({ x, y: planNormalMeanSampleSize({ ...inputs, [parameter]: x }).n }));
  }, [inputs, parameter, plan.message, values]);
  const chartAvailable = data.length > 0 && data.every(point => Number.isFinite(point.y));
  const svgRef = useRef(null);
  const chartWidth = useChartWidth(svgRef);
  
  useEffect(() => {
    if (!svgRef.current || chartWidth <= 0) return;
    
    const svg = d3.select(svgRef.current);
    const width = chartWidth;
    const height = 300;
    const compact = width < 500;
    const margin = { top: 40, right: compact ? 12 : 60, bottom: 80, left: compact ? 52 : 80 };
    const plotWidth = width - margin.left - margin.right;
    svg.attr('viewBox', `0 0 ${width} ${height}`);
    
    svg.selectAll("*").remove();

    if (!chartAvailable) {
      const label = svg.append('text').attr('x', width / 2).attr('y', height / 2)
        .attr('text-anchor', 'middle').attr('fill', '#f3f4f6').attr('font-size', 12);
      if (currentY === null) {
        label.append('tspan').attr('x', width / 2).text('Enter positive ');
        label.append('tspan').attr('x', width / 2).attr('dy', 18).text('finite inputs');
        label.append('tspan').attr('x', width / 2).attr('dy', 18).text(' to draw this chart.');
      } else label.text('Chart unavailable');
      return () => svg.selectAll('*').remove();
    }

    const xScale = d3.scaleLinear()
      .domain([Math.min(values[0], currentX), Math.max(values.at(-1), currentX)])
      .range([margin.left, width - margin.right]);
    const maximumY = Math.max(d3.max(data, d => d.y), currentY);
    const paddedMaximumY = maximumY * 1.1;
    const yScale = d3.scaleLinear()
      .domain([0, Number.isFinite(paddedMaximumY) ? paddedMaximumY : maximumY])
      .range([height - margin.bottom, margin.top]);
    
    // Add axes
    const xAxis = svg.append("g")
      .attr('class', 'x-axis')
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(xScale).ticks(Math.max(2, Math.floor(plotWidth / 65))));
    xAxis.selectAll('text').attr('fill', '#f3f4f6');
    
    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(yScale).ticks(5).tickFormat(d3.format('~s')))
      .selectAll("text")
      .attr("fill", "#f3f4f6");
    
    // Add axis labels
    addChartLabel(xAxis, xLabel, width, compact);
    
    svg.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", 15)
      .attr("x", -height / 2)
      .attr("text-anchor", "middle")
      .attr("fill", "white")
      .attr("font-size", "12px")
      .text("Sample Size (n)");
    
    // Draw line
    const line = d3.line()
      .x(d => xScale(d.x))
      .y(d => yScale(d.y))
      .curve(d3.curveBasis);
    
    svg.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", "#14b8a6")
      .attr("stroke-width", 2)
      .attr("d", line);
    
    // Add current point
    svg.append("circle")
      .attr("cx", xScale(currentX))
      .attr("cy", yScale(currentY))
      .attr("r", 6)
      .attr("fill", "#10b981")
      .attr("stroke", "white")
      .attr("stroke-width", 2);
    
    return () => { svg.selectAll('*').interrupt(); svg.selectAll('*').remove(); };
  }, [chartAvailable, chartWidth, currentX, currentY, data, values, xLabel]);
  
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Parameter to vary" className="flex flex-wrap gap-2 justify-center mb-4">
        {Object.keys(explorationParameters).map(param => (
          <button
            key={param}
            type="button"
            aria-pressed={parameter === param}
            onClick={() => setParameter(param)}
            className={`min-h-11 px-4 py-2 rounded transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300 ${
              parameter === param
                ? 'bg-purple-600 text-white'
                : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
            }`}
          >
            Vary {param === 'E' ? 'Error' : param === 'sigma' ? 'Std Dev' : 'Confidence'}
          </button>
        ))}
      </div>
      
      <div id={descriptionId} className="space-y-1 text-center text-sm text-neutral-200 [overflow-wrap:anywhere]">
        {plan.message ? <p className="text-amber-300">{plan.message} Return to Calculate to edit the inputs.</p> : (
          <>
            <p className="text-lg font-semibold text-emerald-300">Required sample size n = {currentY}</p>
            <p>{chartAvailable ? description : 'Some chart values are too large to represent. Try less extreme inputs.'}</p>
          </>
        )}
      </div>
      <GraphContainer height="300px" className="min-w-0 !p-0 sm:!p-4">
        <svg
          ref={svgRef} width="100%" height="100%" role="img" aria-label="Sample size calculator exploration chart"
          aria-describedby={`${descriptionId} ${descriptionId}-inputs`}
          aria-details={chartAvailable ? `${descriptionId}-values` : undefined}
        />
      </GraphContainer>
      <div id={`${descriptionId}-inputs`} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center [overflow-wrap:anywhere]">
        <div className="bg-neutral-800 rounded p-3">
          <p className="text-xs text-neutral-400">Current σ</p>
          <p className="font-mono text-lg">{inputs.sigma}</p>
        </div>
        <div className="bg-neutral-800 rounded p-3">
          <p className="text-xs text-neutral-400">Current E</p>
          <p className="font-mono text-lg">{inputs.E}</p>
        </div>
        <div className="bg-neutral-800 rounded p-3">
          <p className="text-xs text-neutral-400">Confidence level</p>
          <p className="font-mono text-lg">{inputs.confidence}%</p>
        </div>
      </div>
      {chartAvailable && (
        <details id={`${descriptionId}-values`} className="text-sm text-neutral-200">
          <summary className="cursor-pointer py-3 font-medium text-teal-300 focus-visible:outline-2 focus-visible:outline-teal-300">View chart values</summary>
          <table className="w-full table-fixed text-center tabular-nums [overflow-wrap:anywhere]">
            <caption className="pb-2">Required observations, rounded up</caption>
            <thead>
              <tr><th scope="col">{xLabel}</th><th scope="col">Sample size (n)</th></tr>
            </thead>
            <tbody>
              {data.map(({ x, y }) => (
                <tr key={x} className="border-t border-neutral-700">
                  <th scope="row" className="py-1 font-normal">{x}</th><td>{y}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
});

// Mathematical Framework Component for Budget Constraints
const MathematicalFramework = React.memo(function MathematicalFramework() {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, []);
  
  return (
    <div ref={contentRef} className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 rounded-lg p-6 mb-6 border border-blue-700/30">
      <h4 className="text-lg font-bold text-white mb-4">Mathematical Framework: Cost-Constrained Optimization</h4>
      <p className="text-sm text-neutral-300 mb-4">
        At 95% confidence (z ≈ 1.96), assume independent normal measurements with known σ.
        E is the half-width in the same response units as σ. The chart range is a viewing window.
      </p>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <h5 className="text-emerald-400 font-semibold mb-2">The Optimization Problem</h5>
          <div className="bg-neutral-900/50 rounded p-3 space-y-2">
            <p className="text-sm text-neutral-300 mb-2">Minimize margin of error E subject to:</p>
            <FormulaScroll label="Sample size constraint">
            <div dangerouslySetInnerHTML={{ 
              __html: `\\[n = \\left(\\frac{z_{\\alpha/2} \\cdot \\sigma}{E}\\right)^2\\]` 
            }} />
            </FormulaScroll>
            <FormulaScroll label="Total cost constraint">
            <div dangerouslySetInnerHTML={{ 
              __html: `\\[TC(n) = F + cn \\leq B\\]` 
            }} />
            </FormulaScroll>
            <div className="text-xs text-neutral-400 mt-2">
              where F = fixed costs, c = cost per subject, B = budget
            </div>
          </div>
        </div>
        
        <div>
          <h5 className="text-purple-400 font-semibold mb-2">The Solution</h5>
          <div className="bg-neutral-900/50 rounded p-3 space-y-2">
            <p className="text-sm text-neutral-300 mb-2">Maximum affordable sample size:</p>
            <FormulaScroll label="Maximum affordable sample size">
            <div dangerouslySetInnerHTML={{ 
              __html: `\\[n_{max} = \\left\\lfloor\\frac{B - F}{c}\\right\\rfloor,\\quad n_{max} \\geq 1\\]`
            }} />
            </FormulaScroll>
            <p className="text-sm text-neutral-300 mt-2 mb-1">Minimum achievable error:</p>
            <FormulaScroll label="Minimum achievable margin of error">
            <div dangerouslySetInnerHTML={{ 
              __html: `\\[E_{min} = \\frac{z_{\\alpha/2} \\cdot \\sigma}{\\sqrt{n_{max}}}\\]` 
            }} />
            </FormulaScroll>
          </div>
        </div>
      </div>
      
      <div className="mt-4 bg-yellow-900/20 rounded p-3 border border-yellow-700/30">
        <p className="text-sm text-yellow-300">
          <strong>Key Insight:</strong> Halving the target E multiplies the unrounded sample size and variable costs by 4. Round the planned sample size up to an integer.
        </p>
      </div>
    </div>
  );
});

// Live Calculations Component
const LiveCalculations = React.memo(function LiveCalculations({ scenario, budgetSolution }) {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, [scenario, budgetSolution]);
  const optimalPoint = budgetSolution.status === 'feasible' ? budgetSolution : null;
  
  return (
    <div ref={contentRef} className="bg-neutral-800/50 rounded-lg p-4">
      <h5 className="font-semibold text-amber-400 mb-3">Live Calculations</h5>
      
      <div className="grid md:grid-cols-2 gap-4 text-sm">
        <div className="space-y-2">
          <p className="text-neutral-400">Available for subjects:</p>
          <div className="font-mono text-white bg-neutral-900/50 rounded p-2">
            ${scenario.budgetLimit.toLocaleString()} - ${scenario.fixedCosts.toLocaleString()} = ${(scenario.budgetLimit - scenario.fixedCosts).toLocaleString()}
          </div>
          
          <p className="text-neutral-400 mt-3">Maximum sample size:</p>
          {optimalPoint ? (
            <FormulaScroll className="bg-neutral-900/50 rounded p-2" label="Affordable sample size calculation">
              <span dangerouslySetInnerHTML={{
                __html: `\\(n_{max} = \\left\\lfloor\\frac{${(scenario.budgetLimit - scenario.fixedCosts).toLocaleString()}}{${scenario.costPerSubject}}\\right\\rfloor = ${optimalPoint.n}\\)`
              }} />
            </FormulaScroll>
          ) : <p role="status" className="text-amber-300">{budgetSolution.message}</p>}
        </div>
        
        <div className="space-y-2">
          <p className="text-neutral-400">Minimum achievable error:</p>
          {optimalPoint ? (
            <FormulaScroll className="bg-neutral-900/50 rounded p-2" label="Affordable margin of error calculation">
              <span dangerouslySetInnerHTML={{
                __html: `\\(E_{min} = \\frac{1.96 \\times ${scenario.sigma}}{\\sqrt{${optimalPoint.n}}} \\approx ${optimalPoint.E.toFixed(2)}\\)`
              }} />
            </FormulaScroll>
          ) : <p className="text-neutral-300">No finite margin of error is available for this budget.</p>}
          
          {optimalPoint && (
            <>
              <p className="text-neutral-400 mt-3">Average cost per subject:</p>
              <div className="font-mono text-emerald-400 bg-neutral-900/50 rounded p-2">
                ${(optimalPoint.cost / optimalPoint.n).toFixed(2)} per subject (including fixed costs)
              </div>
            </>
          )}
        </div>
      </div>
      
      {optimalPoint && optimalPoint.n < 30 && (
        <div className="mt-3 bg-red-900/20 rounded p-2 border border-red-700/30">
          <p className="text-xs text-red-300">
            For a nonnormal population, check whether the normal approximation is adequate.
            A sample size of {optimalPoint.n} does not by itself establish that approximation.
          </p>
        </div>
      )}
    </div>
  );
});

// Cost-Benefit Analysis Component
export const CostBenefitAnalysis = React.memo(function CostBenefitAnalysis({ onComplete }) {
  const reducedMotion = useReducedMotion();
  const [scenario, setScenario] = useState({
    costPerSubject: 100,
    fixedCosts: 5000,
    sigma: 15,
    budgetLimit: 55000,
    minPrecision: 0.5,
    maxPrecision: 3
  });
  
  const budgetSolution = useMemo(() => solveBudgetSampleSize(scenario), [scenario]);
  const optimalPoint = budgetSolution.status === 'feasible' ? budgetSolution : null;
  const completionReported = useRef(false);
  const updateScenario = (key, value) => {
    if (scenario[key] === value) return;
    setScenario(previous => ({ ...previous, [key]: value }));
    if (!completionReported.current) {
      completionReported.current = true;
      onComplete?.('cost-benefit-explored');
    }
  };
  const svgRef = useRef(null);
  const chartWidth = useChartWidth(svgRef);
  
  // Calculate total cost for given n
  const calculateCost = useCallback((n) => {
    return scenario.fixedCosts + (n * scenario.costPerSubject);
  }, [scenario]);
  
  // Calculate precision (E) for given n
  const calculatePrecision = useCallback((n) => {
    const z = 1.96; // 95% confidence
    return (z * scenario.sigma) / Math.sqrt(n);
  }, [scenario.sigma]);
  
  useEffect(() => {
    if (!svgRef.current || chartWidth <= 0) return;
    
    const svg = d3.select(svgRef.current);
    const width = chartWidth;
    const height = 500;
    const compact = width < 500;
    const margin = { top: 60, right: compact ? 12 : 140, bottom: 100, left: compact ? 60 : 120 };
    const plotWidth = width - margin.left - margin.right;
    svg.attr('viewBox', `0 0 ${width} ${height}`);
    
    svg.selectAll("*").remove();
    if (budgetSolution.status === 'invalid') {
      svg.append('text').attr('x', width / 2).attr('y', height / 2)
        .attr('text-anchor', 'middle').attr('fill', '#f3f4f6').attr('font-size', 12)
        .text('Enter valid planning inputs to draw this chart.');
      return () => svg.selectAll('*').remove();
    }

    // Generate data points with finer granularity for smooth curve
    const data = [];
    const step = (scenario.maxPrecision - scenario.minPrecision) / 50; // 50 points for smooth curve
    for (let E = scenario.minPrecision; E <= scenario.maxPrecision; E += step) {
      const n = Math.ceil(Math.pow((1.96 * scenario.sigma) / E, 2));
      const cost = calculateCost(n);
      if (cost <= scenario.budgetLimit * 1.5) { // Only include reasonable costs
        data.push({ E, n, cost });
      }
    }
    
    // Include the exact solution when it lies outside the initial viewing window.
    let minimumE = Math.min(scenario.minPrecision, optimalPoint?.E ?? scenario.minPrecision);
    let maximumE = Math.max(scenario.maxPrecision, optimalPoint?.E ?? scenario.maxPrecision);
    if (optimalPoint) {
      const markerInset = Math.min(12, plotWidth / 4);
      const markerX = (optimalPoint.E - minimumE) / (maximumE - minimumE) * plotWidth;
      if (markerX < markerInset) minimumE = optimalPoint.E - (maximumE - optimalPoint.E) * markerInset / (plotWidth - markerInset);
      if (plotWidth - markerX < markerInset) maximumE = optimalPoint.E + (optimalPoint.E - minimumE) * markerInset / (plotWidth - markerInset);
    }

    // Scales
    const xScale = d3.scaleLinear()
      .domain([minimumE, maximumE])
      .range([margin.left, width - margin.right]);
    
    const yScale = d3.scaleLinear()
      .domain([0, scenario.budgetLimit * 1.1])
      .range([height - margin.bottom, margin.top]);
    
    // Create main group
    const g = svg.append("g");
    
    // Add gradient and clipPath
    const defs = svg.append("defs");
    
    // Add clipPath to constrain chart within axes
    const clipPath = defs.append("clipPath")
      .attr("id", "cost-chart-clip");
    
    clipPath.append("rect")
      .attr("x", margin.left)
      .attr("y", margin.top)
      .attr("width", width - margin.left - margin.right)
      .attr("height", height - margin.top - margin.bottom);
    
    const gradient = defs.append("linearGradient")
      .attr("id", "cost-gradient")
      .attr("gradientUnits", "userSpaceOnUse")
      .attr("x1", margin.left)
      .attr("y1", yScale(0))
      .attr("x2", margin.left)
      .attr("y2", yScale(scenario.budgetLimit));
    
    gradient.append("stop")
      .attr("offset", "0%")
      .attr("stop-color", "#10b981")
      .attr("stop-opacity", 0.2);
    
    gradient.append("stop")
      .attr("offset", "100%")
      .attr("stop-color", "#ef4444")
      .attr("stop-opacity", 0.2);
    
    // Axes
    const xAxis = g.append("g")
      .attr('class', 'x-axis')
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(xScale).tickValues(xScale.ticks(Math.max(2, Math.floor(plotWidth / 65))).filter(value => value > 0)).tickSize(-height + margin.top + margin.bottom).tickPadding(10));
    
    xAxis.selectAll("text")
      .attr("fill", "#f3f4f6");
    
    xAxis.selectAll(".tick line")
      .attr("stroke", "#374151")
      .attr("stroke-opacity", 0.3);
    
    addChartLabel(xAxis, 'Margin of Error (E)', width, compact);
    
    const yAxis = g.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(yScale).ticks(6).tickFormat(d => `$${d/1000}k`).tickSize(-plotWidth).tickPadding(10));
    
    yAxis.selectAll("text")
      .attr("fill", "#f3f4f6");
    
    yAxis.selectAll(".tick line")
      .attr("stroke", "#374151")
      .attr("stroke-opacity", 0.3);
    
    yAxis.append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", compact ? -46 : -70)
      .attr("x", -height / 2)
      .attr("fill", "white")
      .attr("text-anchor", "middle")
      .style("font-size", compact ? "12px" : "14px")
      .text("Total Cost ($)");
    
    // Budget limit line
    g.append("line")
      .attr("x1", margin.left)
      .attr("x2", width - margin.right)
      .attr("y1", yScale(scenario.budgetLimit))
      .attr("y2", yScale(scenario.budgetLimit))
      .attr("stroke", "#ef4444")
      .attr("stroke-width", 2.5)
      .attr("stroke-dasharray", "8,4");
    
    g.append("text")
      .attr("x", compact ? width - margin.right : width - margin.right + 10)
      .attr("y", yScale(scenario.budgetLimit) - (compact ? 12 : 0))
      .attr('text-anchor', compact ? 'end' : 'start')
      .attr("fill", "#ef4444")
      .attr("font-size", compact ? "12px" : "14px")
      .attr("font-weight", "600")
      .attr("dominant-baseline", "middle")
      .text("Budget Limit");
    
    // Area under curve
    const area = d3.area()
      .x(d => xScale(d.E))
      .y0(height - margin.bottom)
      .y1(d => yScale(d.cost))
      .curve(d3.curveBasis);
    
    g.append("path")
      .datum(data)
      .attr("fill", "url(#cost-gradient)")
      .attr("d", area)
      .attr("clip-path", "url(#cost-chart-clip)");
    
    // Cost curve
    const line = d3.line()
      .x(d => xScale(d.E))
      .y(d => yScale(d.cost))
      .curve(d3.curveBasis);
    
    g.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", "#10b981")
      .attr("stroke-width", 3)
      .attr("d", line)
      .attr("clip-path", "url(#cost-chart-clip)");
    
    // The integer budget solution is independent of the plotting grid.
    if (optimalPoint) {
      const optimal = optimalPoint;
      
      // Highlight optimal point
      const optimalMarker = g.append("circle")
        .attr("cx", xScale(optimal.E))
        .attr("cy", yScale(optimal.cost))
        .attr("r", reducedMotion ? 8 : 0)
        .attr("fill", "#10b981")
        .attr("stroke", "white")
        .attr("stroke-width", 2);
      if (!reducedMotion) optimalMarker.transition().duration(400).attr('r', 8);
      
      // Annotation with background
      const annotationGroup = g.append("g")
        .attr('class', 'optimal-annotation')
        .attr("transform", `translate(${xScale(optimal.E)}, ${yScale(optimal.cost)})`)
        .attr("opacity", reducedMotion ? 1 : 0);
      
      const annotationText = `Optimal: E=${optimal.E.toFixed(2)}, n=${optimal.n}`;
      const textElement = annotationGroup.append("text")
        .attr("x", 0)
        .attr("y", 0)
        .attr("fill", "white")
        .attr("font-size", compact ? "12px" : "14px")
        .attr("font-weight", "500");
      if (compact) {
        const [precision, sampleSize] = annotationText.split(', ');
        textElement.append('tspan').attr('x', 0).text(`${precision},`);
        textElement.append('tspan').attr('x', 0).attr('dy', 16).text(` ${sampleSize}`);
      } else textElement.text(annotationText);
      
      const bbox = textElement.node().getBBox();
      
      annotationGroup.insert("rect", "text")
        .attr("x", bbox.x - 8)
        .attr("y", bbox.y - 4)
        .attr("width", bbox.width + 16)
        .attr("height", bbox.height + 8)
        .attr("fill", "rgba(0,0,0,0.8)")
        .attr("rx", 4);
      
      // Position annotation to avoid overlap
      const annotationX = Math.max(8 - bbox.x, Math.min(width - bbox.x - bbox.width - 8, xScale(optimal.E) + 20));
      const annotationY = Math.max(4 - bbox.y, yScale(optimal.cost) - 20);
      
      annotationGroup
        .attr("transform", `translate(${annotationX}, ${annotationY})`);
      if (!reducedMotion) annotationGroup.transition().duration(200).attr('opacity', 1);
    }
    
    return () => { svg.selectAll('*').interrupt(); svg.selectAll('*').remove(); };
  }, [scenario, calculateCost, chartWidth, reducedMotion, optimalPoint, budgetSolution]);
  
  return (
    <VisualizationSection>
      <h3 className="text-xl font-bold text-white mb-6">
        Cost-Benefit Analysis: Optimizing Precision Within Budget
      </h3>
      
      {/* Mathematical Framework */}
      <MathematicalFramework />
      
      {/* Controls in a horizontal layout */}
      <div className="mb-6 bg-neutral-800/50 rounded-lg p-4">
        <h4 className="font-semibold text-emerald-400 mb-4">Scenario Parameters</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm text-neutral-400 mb-2">
              Cost per Subject
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="10"
                max="500"
                step="10"
                value={scenario.costPerSubject}
                aria-label="Cost per Subject"
                onChange={(e) => updateScenario('costPerSubject', Number(e.target.value))}
                className="min-w-0 flex-1"
              />
              <span className="text-sm font-mono text-white w-16">${scenario.costPerSubject}</span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm text-neutral-400 mb-2">
              Fixed Costs
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="0"
                max="20000"
                step="1000"
                value={scenario.fixedCosts}
                aria-label="Fixed Costs"
                onChange={(e) => updateScenario('fixedCosts', Number(e.target.value))}
                className="min-w-0 flex-1"
              />
              <span className="text-sm font-mono text-white w-16">${(scenario.fixedCosts/1000).toFixed(0)}k</span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm text-neutral-400 mb-2">
              Budget Limit
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="10000"
                max="200000"
                step="5000"
                value={scenario.budgetLimit}
                aria-label="Budget Limit"
                onChange={(e) => updateScenario('budgetLimit', Number(e.target.value))}
                className="min-w-0 flex-1"
              />
              <span className="text-sm font-mono text-white w-20">${(scenario.budgetLimit/1000).toFixed(0)}k</span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm text-neutral-400 mb-2">
              Population SD (σ)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="5"
                max="30"
                value={scenario.sigma}
                aria-label="Population SD (σ)"
                onChange={(e) => updateScenario('sigma', Number(e.target.value))}
                className="min-w-0 flex-1"
              />
              <span className="text-sm font-mono text-white w-8">{scenario.sigma}</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Live Calculations Panel */}
      <LiveCalculations scenario={scenario} budgetSolution={budgetSolution} />
      
      {/* Main visualization with full width */}
      <div className="space-y-4 mt-6">
        <GraphContainer height="500px" className="min-w-0 !p-0 sm:!p-4">
          <svg ref={svgRef} width="100%" height="100%" role="img" aria-label="Sample size budget chart" />
        </GraphContainer>
        
        {/* Results and insights in a row below */}
        <div className="grid md:grid-cols-2 gap-4">
          {/* Optimal Solution */}
          {optimalPoint && (
            <div
              className="bg-emerald-900/20 rounded-lg p-4 border border-emerald-500/30"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <h5 className="font-semibold text-emerald-400 mb-3">
                Optimal Solution
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <span className="text-neutral-400">Sample Size:</span>
                  <span className="font-mono text-white ml-2">n = {optimalPoint.n}</span>
                </div>
                <div>
                  <span className="text-neutral-400">Margin of Error:</span>
                  <span className="font-mono text-white ml-2">E = {optimalPoint.E.toFixed(2)} response units</span>
                </div>
                <div>
                  <span className="text-neutral-400">Total Cost:</span>
                  <span className="font-mono text-white ml-2">${optimalPoint.cost.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-neutral-400">Budget Used:</span>
                  <span className="font-mono text-white ml-2">{((optimalPoint.cost / scenario.budgetLimit) * 100).toFixed(0)}%</span>
                </div>
              </div>
            </div>
          )}
          
          {/* Key Insights with Mathematical Context */}
          <div className="bg-neutral-800/50 rounded-lg p-4">
            <p className="text-neutral-400 mb-2 font-semibold">Understanding the Trade-offs:</p>
            <ul className="space-y-2 text-sm text-neutral-300">
              <li className="flex items-start gap-2">
                <span className="text-emerald-400">•</span>
                <div>
                  <span className="font-semibold">Hyperbolic relationship:</span> Cost increases as 1/E²
                  <div className="text-xs text-neutral-400 mt-1">
                    Halving target error from 2 to 1 quadruples the unrounded sample size and variable costs; round n up.
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-yellow-400">•</span>
                <div>
                  <span className="font-semibold">Fixed cost impact:</span> ${scenario.fixedCosts.toLocaleString()} reduces available funds
                  <div className="text-xs text-neutral-400 mt-1">
                    Higher fixed costs = fewer subjects = less precision achievable
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-400">•</span>
                <div>
                  <span className="font-semibold">Diminishing returns:</span> Each $ buys less precision as E decreases
                  <div className="text-xs text-neutral-400 mt-1">
                    At higher cost, the achievable reduction in E per additional dollar becomes smaller.
                  </div>
                </div>
              </li>
              {optimalPoint && (
                <li className="flex items-start gap-2">
                  <span className="text-blue-400">•</span>
                  <div>
                    <span className="font-semibold">Inverse half-width per $1K:</span> {((1 / optimalPoint.E) / (optimalPoint.cost / 1000)).toFixed(2)} per $1K
                    <div className="text-xs text-neutral-400 mt-1">
                      This compares 1/E per thousand dollars spent; E is measured in response units.
                    </div>
                  </div>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </VisualizationSection>
  );
});

// Real-World Scenarios Component
export const RealWorldScenarios = React.memo(function RealWorldScenarios({ onComplete }) {
  const [selectedScenario, setSelectedScenario] = useState('medical');
  const exploredScenarios = useRef(new Set());
  const completionReported = useRef(false);
  
  const scenarios = {
    medical: {
      title: 'Clinical Trial',
      description: 'Estimating mean blood pressure after treatment',
      icon: Heart,
      color: '#ef4444',
      parameters: {
        sigma: 12, // mmHg
        E: 2, // desired half-width in mmHg
        confidence: 95,
        context: 'Illustrative estimation of a mean: 95% confidence and ±2 mmHg precision under the stated assumptions'
      },
      considerations: [
        'Patient safety is paramount',
        'Recruitment costs are high (~$500/patient)',
        'Illustrative expected loss: 15% of enrolled observations',
        'Ethical review adds fixed costs'
      ]
    },
    manufacturing: {
      title: 'Quality Control',
      description: 'Monitoring product dimensions',
      icon: Factory,
      color: '#3b82f6',
      parameters: {
        sigma: 0.05, // mm
        E: 0.01, // tolerance
        confidence: 99,
        context: 'Six Sigma requires tight tolerances'
      },
      considerations: [
        'Automated measurement is cheap (~$1/unit)',
        'High volume production (1000s/day)',
        'Cost of defects is very high',
        'Real-time monitoring preferred'
      ]
    },
    market: {
      title: 'Market Research',
      description: 'Estimating customer satisfaction',
      icon: TrendingUp,
      color: '#10b981',
      parameters: {
        sigma: 1.2, // satisfaction scale SD
        E: 0.1, // desired precision
        confidence: 90,
        context: 'Business decisions need reasonable confidence'
      },
      considerations: [
        'Survey fatigue affects response rate',
        'Online surveys are cost-effective (~$10/response)',
        'Seasonal variations exist',
        'Demographic stratification important'
      ]
    }
  };
  
  const scenario = scenarios[selectedScenario];
  
  // Calculate z-value
  const getZ = (confidence) => {
    const zValues = { 90: 1.645, 95: 1.960, 99: 2.576 };
    return zValues[confidence] || 1.960;
  };
  
  const n = Math.ceil(Math.pow((getZ(scenario.parameters.confidence) * 
    scenario.parameters.sigma) / scenario.parameters.E, 2));
  const enrollmentPlan = planEnrollmentForExpectedLoss(n, 0.15);

  const selectScenario = (key) => {
    setSelectedScenario(key);
    exploredScenarios.current.add(key);
    if (exploredScenarios.current.size === Object.keys(scenarios).length && !completionReported.current) {
      completionReported.current = true;
      onComplete?.('scenarios-explored');
    }
  };
  
  return (
    <VisualizationSection>
      <h3 className="text-xl font-bold text-white mb-6">
        Real-World Applications
      </h3>
      
      {/* Scenario Selector */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {Object.entries(scenarios).map(([key, scen]) => {
          const Icon = scen.icon;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selectedScenario === key}
              onClick={() => selectScenario(key)}
              className={`p-4 rounded-lg border-2 transition-all ${
                selectedScenario === key
                  ? 'border-current shadow-lg'
                  : 'border-neutral-700 hover:border-neutral-600'
              }`}
              style={{
                borderColor: selectedScenario === key ? scen.color : undefined,
                backgroundColor: selectedScenario === key 
                  ? `${scen.color}20` 
                  : 'rgb(38 38 38)'
              }}
            >
              <Icon className="w-8 h-8 mx-auto mb-2" style={{
                color: selectedScenario === key ? scen.color : '#e5e5e5'
              }} />
              <p className="font-semibold">{scen.title}</p>
              <p className="text-xs text-neutral-400 mt-1">{scen.description}</p>
            </button>
          );
        })}
      </div>
      
      {/* Scenario Details */}
      <div
        key={selectedScenario}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-neutral-800 rounded-xl p-6"
      >
        <div className="grid md:grid-cols-2 gap-6">
          {/* Parameters */}
          <div>
            <h4 className="font-semibold text-white mb-4">Study Parameters</h4>
            
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-neutral-700">
                <span className="text-neutral-400">Population SD (σ)</span>
                <span className="font-mono">{scenario.parameters.sigma}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-neutral-700">
                <span className="text-neutral-400">Margin of Error (E)</span>
                <span className="font-mono">±{scenario.parameters.E}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-neutral-700">
                <span className="text-neutral-400">Confidence Level</span>
                <span className="font-mono">{scenario.parameters.confidence}%</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-neutral-400">Required Sample Size</span>
                <span className="font-mono text-2xl" style={{ color: scenario.color }}>
                  n = {n}
                </span>
              </div>
            </div>
            
            <div className="mt-4 p-3 bg-neutral-900/50 rounded text-sm">
              <p className="text-neutral-400 mb-1">Context:</p>
              <p>{scenario.parameters.context}</p>
            </div>
          </div>
          
          {/* Considerations */}
          <div>
            <h4 className="font-semibold text-white mb-4">
              Practical Considerations
            </h4>
            
            <div className="space-y-3">
              {scenario.considerations.map((consideration, idx) => (
                <div
                  key={idx}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                       style={{ backgroundColor: `${scenario.color}30` }}>
                    <Check className="w-4 h-4" style={{ color: scenario.color }} />
                  </div>
                  <p className="text-sm">{consideration}</p>
                </div>
              ))}
            </div>
            
            <div
              className="mt-6 p-4 rounded-lg hover:scale-[1.02] transition-transform"
              style={{ backgroundColor: `${scenario.color}10` }}
            >
              <p className="text-sm font-semibold mb-2" style={{ color: scenario.color }}>
                Sample Size Recommendation
              </p>
              <p className="text-sm">
                Plan for n = {enrollmentPlan.enrollment} to retain {n} observations in expectation with 15% loss.
              </p>
              <p className="text-xs mt-2 text-neutral-400">
                This expected-retention allowance does not guarantee enough usable observations
                or remove bias from missing data.
              </p>
              {selectedScenario === 'medical' && (
                <p className="text-xs mt-2 text-neutral-400">
                  Estimated cost: ${(enrollmentPlan.enrollment * 500).toLocaleString()} + fixed costs
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </VisualizationSection>
  );
});

// Stage Content Renderer
const StageContent = React.memo(function StageContent({ 
  stage, 
  onActivityComplete, 
  savedCalculations, 
  onSaveCalculation 
}) {
  const contentRef = useRef(null);
  
  // Process MathJax
  useMathJax(contentRef, [stage]);
  
  return (
    <div ref={contentRef} className="space-y-8">
      {stage.id === 'DISCOVER' && (
        <>
          <MathematicalFoundation />
          <VisualExploration onComplete={onActivityComplete} />
          
          <div
            className="bg-blue-900/20 rounded-lg p-6 border border-blue-500/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <h4 className="font-semibold text-blue-400 mb-3">
              Discovery Summary
            </h4>
            <div className="space-y-2 text-sm">
              <p>• Sample size has an inverse square relationship with margin of error</p>
              <p>• Doubling precision (halving E) quadruples the required sample size</p>
              <p>• Higher confidence levels require larger samples, but the effect is less dramatic</p>
              <p>• Population variability (σ) has a direct square relationship with sample size</p>
            </div>
          </div>
        </>
      )}
      
      {stage.id === 'CALCULATE' && (
        <>
          <QuickReferenceCard />
          <InteractiveFormulaBuilder onComplete={onActivityComplete} />
          <ExamPracticeProblems onComplete={onActivityComplete} />
          <SampleSizeCalculator 
            onComplete={onActivityComplete} 
            onSaveCalculation={onSaveCalculation}
          />
        </>
      )}
      
      {stage.id === 'APPLY' && (
        <>
          <CostBenefitAnalysis onComplete={onActivityComplete} />
          <RealWorldScenarios onComplete={onActivityComplete} />
          
          {savedCalculations.length > 0 && (
            <div
              className="bg-emerald-900/20 rounded-lg p-6 border border-emerald-500/30"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <h4 className="font-semibold text-emerald-400 mb-3">
                Your Saved Calculations
              </h4>
              <div className="grid md:grid-cols-2 gap-3">
                {savedCalculations.map((calc, index) => (
                  <div key={calc.id} className="bg-neutral-800 rounded p-3 text-sm">
                    <p className="font-mono">
                      σ={calc.sigma}, E={calc.E}, {calc.confidence}% → n={calc.n}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {new Date(calc.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
});

// Main Component
const SAMPLE_SIZE_ACTIVITY = 'chapter-5:sample-size';
const validLearningMode = mode => Object.values(LEARNING_MODES).includes(mode);

export function SampleSizeLearningPage() {
  const learning = useLearningActivity(SAMPLE_SIZE_ACTIVITY);
  return <SampleSizeCalculation key={learning.resetGeneration} learning={learning} />;
}

export default function SampleSizeCalculation({ learning } = {}) {
  const scope = learning?.resetGeneration || 'session';
  const savedMode = learning?.resume?.kind === 'tab' && learning.resume.activityId === null && validLearningMode(learning.resume.positionId)
    ? learning.resume.positionId : LEARNING_MODES.FOUNDATIONS;
  const [selection, setSelection] = useState(null);
  const mode = selection?.scope === scope ? selection.id : savedMode;
  const [currentStage, setCurrentStage] = useState('DISCOVER');
  const [completedActivities, setCompletedActivities] = useState(new Set());
  const [savedCalculations, setSavedCalculations] = useState([]);
  const [savingStudy, setSavingStudy] = useState(false);
  const [studyMessage, setStudyMessage] = useState(null);
  const progressHeadingId = useId();
  const studied = learning?.isCompleted(SAMPLE_SIZE_ACTIVITY) || false;
  const locallySaved = learning?.persistenceStatus === 'persisted' && !learning.pendingLocalWrites;

  const captureContext = learning?.captureWriteContext;
  const getResetGeneration = learning?.getResetGeneration;
  const setResume = learning?.setResume;
  const loading = learning?.loading;
  const currentWork = useCallback(() => {
    const context = captureContext?.(SAMPLE_SIZE_ACTIVITY);
    return context && getResetGeneration(SAMPLE_SIZE_ACTIVITY, context) === scope;
  }, [captureContext, getResetGeneration, scope]);
  const changeMode = useCallback(id => {
    if (!validLearningMode(id) || loading || (!setResume && id === mode)) return;
    const next = { scope, id };
    setSelection(next);
    if (!setResume) return;
    const context = captureContext(SAMPLE_SIZE_ACTIVITY);
    if (!context) return;
    void setResume(SAMPLE_SIZE_ACTIVITY, { activityId: null, kind: 'tab', positionId: id }, { context }).then(saved => {
      if (saved && currentWork()) setSelection(previous => previous === next ? null : previous);
    });
  }, [loading, mode, scope, setResume, captureContext, currentWork]);
  const markStudied = async () => {
    if (!learning || learning.loading || savingStudy || studied) return;
    const context = learning.captureWriteContext(SAMPLE_SIZE_ACTIVITY);
    if (!context) return;
    setSavingStudy(true); setStudyMessage(null);
    try {
      const saved = await learning.completeActivity(SAMPLE_SIZE_ACTIVITY, { sourceKey: 'sample-size-explicit-study', context });
      if (currentWork()) setStudyMessage(saved ? 'Study saved in this browser.' : 'The study record could not be saved. Your existing records are retained.');
    } finally { if (currentWork()) setSavingStudy(false); }
  };
  
  const handleActivityComplete = useCallback((activity) => {
    setCompletedActivities(prev => new Set([...prev, activity]));
  }, []);
  
  const handleSaveCalculation = useCallback((calc) => {
    setSavedCalculations(prev => [...prev, calc]);
  }, []);
  
  return (
    <>
      <VisualizationContainer
        className="min-w-0 !p-3 sm:!p-5 [&_.grid>*]:min-w-0"
        title="5.3 Sample Size Determination"
        description="Find the perfect balance between precision, confidence, and cost"
      >
      <BackToHub chapter={5} />
      
      <fieldset disabled={Boolean(learning?.loading)} aria-busy={Boolean(learning?.loading)} className="min-w-0 border-0 p-0">
      <LearningPathNavigation
        mode={mode} 
        onModeChange={changeMode}
      />
      
      {/* FOUNDATIONS Mode */}
      <div style={{ display: mode === LEARNING_MODES.FOUNDATIONS ? 'block' : 'none' }}>
        {/* Conceptual Introduction */}
        <div className="mb-8 p-6 bg-gradient-to-br from-teal-900/20 to-blue-900/20 rounded-lg border border-teal-700/50">
        <h2 className="text-2xl font-bold text-teal-400 mb-4">The Fundamental Question</h2>
        <div className="space-y-4 text-neutral-300">
          <p>
            Before collecting any data, researchers face a critical question: 
            <span className="text-teal-400 font-semibold"> "How many observations do we need?"</span> 
            Too few and your results are unreliable. Too many and you waste time and money.
          </p>
          <div className="bg-neutral-800/50 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-400 mb-2">The Three-Way Trade-off</h3>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-teal-400">1.</span>
                <div>
                  <span className="font-semibold">Precision (E):</span> How narrow should the interval be?
                  A political poll with ±10% is less useful than one with ±3%.
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400">2.</span>
                <div>
                  <span className="font-semibold">Confidence (1-α):</span> What coverage should the method achieve across repeated samples?
                  95% is a common choice; 99% coverage requires a larger sample under the same assumptions.
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-teal-400">3.</span>
                <div>
                  <span className="font-semibold">Cost/Time:</span> What resources are available? 
                  Each additional subject costs money and time.
                </div>
              </li>
            </ul>
          </div>
          <p className="text-sm italic text-neutral-400">
            This section teaches you to optimize this trade-off using mathematical precision.
          </p>
        </div>
      </div>
        
        {/* Additional Foundations Content */}
        <MathematicalFoundation />
        <VisualExploration onComplete={handleActivityComplete} />
      </div>
      
      {/* PRACTICE Mode */}
      <div style={{ display: mode === LEARNING_MODES.PRACTICE ? 'block' : 'none' }}>
        <InteractiveFormulaBuilder onComplete={handleActivityComplete} />
        <SampleSizeCalculator 
          onComplete={handleActivityComplete} 
          onSaveCalculation={handleSaveCalculation} 
        />
        <ExamPracticeProblems onComplete={handleActivityComplete} />
      </div>
      
      {/* APPLICATIONS Mode */}
      <div style={{ display: mode === LEARNING_MODES.APPLICATIONS ? 'block' : 'none' }}>
        <CostBenefitAnalysis onComplete={handleActivityComplete} />
        <RealWorldScenarios onComplete={handleActivityComplete} />
      </div>

      </fieldset>
      {learning && <section aria-labelledby={progressHeadingId} className="mt-8 rounded-lg border border-teal-700/50 bg-teal-900/10 p-4 sm:p-6">
        <h2 id={progressHeadingId} className="text-lg font-semibold text-teal-300">Your study record</h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-300">A study record reflects your own review of this lesson. Quiz results are tracked separately.</p>
        <p className="mt-2 text-sm leading-relaxed text-neutral-300">Your learning mode is kept on this device for this profile. Calculations and practice answers stay in this visit.</p>
        <p role="status" className="mt-3 text-sm text-neutral-300">{learning.loading ? 'Checking saved progress…'
          : learning.persistenceStatus === 'session-only' ? 'Recent changes are kept only for this visit. Back them up in Your progress before leaving.'
          : learning.pendingLocalWrites ? 'Saving on this device…'
          : studied ? 'Study recorded for this profile.' : 'Mark this lesson after you have studied it.'}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" disabled={learning.loading || !learning.supported || savingStudy || studied} onClick={markStudied} className="min-h-11 rounded-lg bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700 disabled:cursor-default disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300">{studied ? locallySaved ? 'Lesson studied' : 'Studied for this visit' : savingStudy ? 'Recording study…' : 'Mark as studied'}</button>
          {learning.persistenceStatus === 'session-only' && <button type="button" onClick={() => learning.retryLocalPersistence()} className="min-h-11 rounded-lg border border-neutral-600 px-4 py-2 text-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300">Try saving again</button>}
          <a href="/progress" className="flex min-h-11 items-center rounded-lg px-4 py-2 text-teal-300 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300">Your progress</a>
        </div>
        {studyMessage && <p role="status" className="mt-3 text-sm text-neutral-300">{studyMessage}</p>}
      </section>}
      
      <SectionComplete chapter={5} status="navigation" />
      </VisualizationContainer>
    </>
  );
}
