"use client";
import React, { useState, useEffect, useRef } from "react";
import { useMathJax } from '@/hooks/useMathJax';
import * as d3 from "@/utils/d3-utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  VisualizationContainer, 
  VisualizationSection
} from '../ui/VisualizationContainer';
import { createColorScheme } from '../../lib/design-system';
import BackToHub from '../ui/BackToHub';
import { ChartLine, TrendingUp, Activity, Target, Eye, EyeOff } from 'lucide-react';

import { CORRELATION_EXAMPLE_DATA as fuelData } from '@/lib/statistics/correlationExample';
import { optimalRegression } from '@/lib/statistics/leastSquaresExample';
import styles from '../shared/LessonPlot.module.css';
import LineComparisonDemo from './LineComparisonDemo';

const chapterColors = createColorScheme('regression');

// Introduction Section with LaTeX
const RegressionIntroduction = React.memo(function RegressionIntroduction() {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, []);
  
  return (
    <VisualizationSection>
      <div ref={contentRef} className="text-gray-300">
        <h3 className="text-xl font-semibold text-white mb-2">A model for heating value</h3>
        <p>For each fuel sample, X is its specific gravity and Y is its heating value.</p>
        <div className="text-center text-lg text-teal-300">
          <span dangerouslySetInnerHTML={{ __html: `\\[Y = \\beta_0 + \\beta_1 X + \\varepsilon\\]` }} />
        </div>
        <p>
          The intercept <span dangerouslySetInnerHTML={{ __html: `\\(\\beta_0\\)` }} /> and
          slope <span dangerouslySetInnerHTML={{ __html: `\\(\\beta_1\\)` }} /> describe the mean heating value at a given X.
          The error <span dangerouslySetInnerHTML={{ __html: `\\(\\varepsilon\\)` }} /> is the deviation from that mean.
        </p>
      </div>
    </VisualizationSection>
  );
});

// Mathematical Framework Section
const MathematicalFramework = React.memo(function MathematicalFramework() {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, []);
  
  return (
    <VisualizationSection className="bg-neutral-800/30 rounded-lg p-6">
      <h3 className="text-xl font-bold text-teal-400 mb-6">Mathematical Framework</h3>
      
      <div ref={contentRef} className="grid md:grid-cols-2 gap-6">
        {/* Card 1: Least Squares Criterion */}
        <div className="bg-neutral-900/50 rounded-lg p-4 border border-neutral-700/50">
          <h4 className="font-bold text-white mb-3 flex items-center gap-2">
            <Target className="w-5 h-5 text-teal-400" />
            Least Squares Criterion
          </h4>
          <div className="text-sm text-neutral-300">
            <p className="mb-2">We minimize the sum of squared residuals:</p>
            <div className="text-center text-teal-400 my-3">
              <span dangerouslySetInnerHTML={{ __html: `\\[\\text{SSE} = \\sum_{i=1}^{n} (y_i - \\hat{y}_i)^2\\]` }} />
            </div>
            <p>where <span dangerouslySetInnerHTML={{ __html: `\\(\\hat{y}_i = b_0 + b_1 x_i\\)` }} /> is the predicted value.</p>
          </div>
        </div>
        
        {/* Card 2: Normal Equations */}
        <div className="bg-neutral-900/50 rounded-lg p-4 border border-neutral-700/50">
          <h4 className="font-bold text-white mb-3 flex items-center gap-2">
            <ChartLine className="w-5 h-5 text-teal-400" />
            Normal Equations
          </h4>
          <div className="text-sm text-neutral-300">
            <p className="mb-2">The least squares estimates are:</p>
            <div className="text-center text-teal-400 my-3 space-y-2">
              <div dangerouslySetInnerHTML={{ __html: `\\[b_1 = \\frac{S_{xy}}{S_{xx}} = \\frac{\\sum(x_i - \\bar{x})(y_i - \\bar{y})}{\\sum(x_i - \\bar{x})^2}\\]` }} />
              <div dangerouslySetInnerHTML={{ __html: `\\[b_0 = \\bar{y} - b_1\\bar{x}\\]` }} />
            </div>
          </div>
        </div>
        
        {/* Card 3: Standard Errors */}
        <div className="bg-neutral-900/50 rounded-lg p-4 border border-neutral-700/50">
          <h4 className="font-bold text-white mb-3 flex items-center gap-2">
            <Activity className="w-5 h-5 text-teal-400" />
            Standard Errors
          </h4>
          <div className="text-sm text-neutral-300">
            <p className="mb-2">Measures of uncertainty:</p>
            <div className="text-center text-teal-400 my-3 space-y-2">
              <div dangerouslySetInnerHTML={{ __html: `\\[\\text{SE}(b_1) = \\frac{\\hat{\\sigma}}{\\sqrt{S_{xx}}}\\]` }} />
              <div dangerouslySetInnerHTML={{ __html: `\\[\\text{SE}(b_0) = \\hat{\\sigma}\\sqrt{\\frac{1}{n} + \\frac{\\bar{x}^2}{S_{xx}}}\\]` }} />
            </div>
          </div>
        </div>
        
        {/* Card 4: Model Assumptions */}
        <div className="bg-neutral-900/50 rounded-lg p-4 border border-neutral-700/50">
          <h4 className="font-bold text-white mb-3 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-teal-400" />
            Model Assumptions
          </h4>
          <div className="text-sm text-neutral-300">
            <ul className="space-y-1">
              <li>• <strong>Linearity:</strong> True relationship is linear</li>
              <li>• <strong>Independence:</strong> Errors are independent</li>
              <li>• <strong>Constant variance:</strong> <span dangerouslySetInnerHTML={{ __html: `\\(\\text{Var}(\\varepsilon_i) = \\sigma^2\\)` }} /></li>
              <li>• <strong>Normality:</strong> <span dangerouslySetInnerHTML={{ __html: `\\(\\varepsilon_i \\sim N(0, \\sigma^2)\\)` }} /></li>
            </ul>
          </div>
        </div>
      </div>
    </VisualizationSection>
  );
});

// Why Squared Errors Visualization
const WhySquaredErrors = React.memo(function WhySquaredErrors() {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, []);
  
  return (
    <div ref={contentRef} className="grid md:grid-cols-3 gap-4 mt-4">
      {/* Method 1: Sum of Errors */}
      <div className="bg-neutral-900/50 rounded-lg p-4 border border-neutral-700/50">
        <h4 className="font-bold text-white mb-3">Sum of Errors</h4>
        <div className="text-sm text-neutral-300">
          <div className="text-center text-red-400 my-3">
            <span dangerouslySetInnerHTML={{ __html: `\\[\\sum_{i=1}^{n} (y_i - \\hat{y}_i)\\]` }} />
          </div>
          <p className="text-red-300 mb-2">❌ Problem: Positive and negative errors cancel out!</p>
          <div className="bg-neutral-800/50 rounded p-2 text-xs">
            Example: +2 + (-2) = 0 (misleading!)
          </div>
        </div>
      </div>
      
      {/* Method 2: Sum of Absolute Errors */}
      <div className="bg-neutral-900/50 rounded-lg p-4 border border-neutral-700/50">
        <h4 className="font-bold text-white mb-3">Sum of Absolute Errors</h4>
        <div className="text-sm text-neutral-300">
          <div className="text-center text-yellow-400 my-3">
            <span dangerouslySetInnerHTML={{ __html: `\\[\\sum_{i=1}^{n} |y_i - \\hat{y}_i|\\]` }} />
          </div>
          <p className="text-yellow-300 mb-2">An absolute value has a corner at zero.</p>
          <div className="bg-neutral-800/50 rounded p-2 text-xs">
            Large errors carry less weight here than when squared.
          </div>
        </div>
      </div>
      
      {/* Method 3: Sum of Squared Errors */}
      <div className="bg-neutral-900/50 rounded-lg p-4 border border-green-700/50">
        <h4 className="font-bold text-white mb-3">Sum of Squared Errors</h4>
        <div className="text-sm text-neutral-300">
          <div className="text-center text-green-400 my-3">
            <span dangerouslySetInnerHTML={{ __html: `\\[\\sum_{i=1}^{n} (y_i - \\hat{y}_i)^2\\]` }} />
          </div>
          <p className="text-green-300 mb-2">✓ Differentiable everywhere</p>
          <p className="text-green-300 mb-2">✓ Penalizes large errors more</p>
          <p className="text-green-300">✓ Unique fit when the x values vary</p>
        </div>
      </div>
    </div>
  );
});

// Worked Example Component
const WorkedExample = React.memo(function WorkedExample() {
  const contentRef = useRef(null);
  
  useMathJax(contentRef, []);
  
  const stats = optimalRegression;
  
  return (
    <div ref={contentRef} className="space-y-6 mt-4">
      {/* Given Information */}
      <div className="bg-neutral-900/50 rounded-lg p-4">
        <h4 className="font-bold text-white mb-3">Given Information</h4>
        <ul className="space-y-2 text-sm text-neutral-300">
          <li>• Sample size: <span dangerouslySetInnerHTML={{ __html: `\\(n = ${stats.n}\\)` }} /></li>
          <li>• Mean of X: <span dangerouslySetInnerHTML={{ __html: `\\(\\bar{x} = ${stats.xMean.toFixed(3)}\\)` }} /></li>
          <li>• Mean of Y: <span dangerouslySetInnerHTML={{ __html: `\\(\\bar{y} = ${stats.yMean.toFixed(3)}\\)` }} /></li>
          <li>• <span dangerouslySetInnerHTML={{ __html: `\\(S_{xx} = ${stats.sxx.toFixed(3)}\\)` }} /></li>
          <li>• <span dangerouslySetInnerHTML={{ __html: `\\(S_{xy} = ${stats.sxy.toFixed(3)}\\)` }} /></li>
        </ul>
      </div>
      
      {/* Step 1: Calculate Slope */}
      <div className="bg-neutral-900/50 rounded-lg p-4">
        <h4 className="font-bold text-white mb-3">Step 1: Calculate Slope (b₁)</h4>
        <div className="text-sm text-neutral-300 space-y-2">
          <p>Using the formula:</p>
          <div className="text-center my-3">
            <span dangerouslySetInnerHTML={{ __html: `\\[b_1 = \\frac{S_{xy}}{S_{xx}} = \\frac{${stats.sxy.toFixed(5)}}{${stats.sxx.toFixed(5)}} \\approx ${stats.b1.toFixed(3)}\\]` }} />
          </div>
          <p>A 0.1 increase in specific gravity corresponds to an increase of about {(stats.b1 * 0.1).toFixed(2)} Btu in the predicted heating value.</p>
        </div>
      </div>
      
      {/* Step 2: Calculate Intercept */}
      <div className="bg-neutral-900/50 rounded-lg p-4">
        <h4 className="font-bold text-white mb-3">Step 2: Calculate Intercept (b₀)</h4>
        <div className="text-sm text-neutral-300 space-y-2">
          <p>Using the formula:</p>
          <div className="text-center my-3">
            <span dangerouslySetInnerHTML={{ __html: `\\[b_0 = \\bar{y} - b_1\\bar{x} \\approx ${stats.b0.toFixed(3)}\\]` }} />
          </div>
        </div>
      </div>
      
      {/* Final Equation */}
      <div className="bg-gradient-to-br from-blue-900/30 to-cyan-900/30 rounded-lg p-4 border border-blue-700/50">
        <h4 className="font-bold text-white mb-3">Regression Equation</h4>
        <div className="text-center text-xl text-blue-300">
          <span dangerouslySetInnerHTML={{ __html: `\\[\\hat{y} = ${stats.b0.toFixed(2)} + ${stats.b1.toFixed(2)}x\\]` }} />
        </div>
        <p className="text-sm text-gray-300 mt-3 text-center">
          Heating Value = {stats.b0.toFixed(2)} + {stats.b1.toFixed(2)} × (Specific Gravity)
        </p>
      </div>
    </div>
  );
});

// Centroid Property Demo
const CentroidProperty = React.memo(function CentroidProperty() {
  const vizRef = useRef(null);
  
  useEffect(() => {
    if (!vizRef.current) return;
    
    const width = 300;
    const height = 200;
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    
    // Clear previous
    d3.select(vizRef.current).selectAll("*").remove();
    
    const svg = d3.select(vizRef.current)
      .attr("viewBox", `0 0 ${width} ${height}`);
    
    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Scales
    const xScale = d3.scaleLinear()
      .domain([0.82, 1.60])
      .range([0, innerWidth]);
    
    const yScale = d3.scaleLinear()
      .domain([85, 100])
      .range([innerHeight, 0]);
    
    // Axes
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).ticks(5))
      .style("color", "#bac9da");
    
    g.append("g")
      .call(d3.axisLeft(yScale).ticks(5))
      .style("color", "#bac9da");
    
    g.selectAll(".sample-point")
      .data(fuelData)
      .enter()
      .append("circle")
      .attr("cx", d => xScale(d.x))
      .attr("cy", d => yScale(d.y))
      .attr("r", 3)
      .attr("fill", chapterColors.primary)
      .attr("opacity", 0.3);
    
    // Draw the optimal regression line
    const lineData = [
      { x: 0.82, y: optimalRegression.b0 + optimalRegression.b1 * 0.82 },
      { x: 1.60, y: optimalRegression.b0 + optimalRegression.b1 * 1.60 }
    ];
    
    const line = d3.line()
      .x(d => xScale(d.x))
      .y(d => yScale(d.y));
    
    g.append("path")
      .datum(lineData)
      .attr("fill", "none")
      .attr("stroke", chapterColors.primary)
      .attr("stroke-width", 3)
      .attr("stroke-linecap", "round")
      .style("filter", "drop-shadow(0 0 6px rgba(16, 185, 129, 0.5))")
      .attr("d", line);
    
    // Centroid
    const cx = xScale(optimalRegression.xMean);
    const cy = yScale(optimalRegression.yMean);
    
    // Draw centroid with emphasis
    g.append("circle")
      .attr("cx", cx)
      .attr("cy", cy)
      .attr("r", 6)
      .attr("fill", chapterColors.chart.secondary)
      .attr("stroke", "#fff")
      .attr("stroke-width", 2);
    
  }, []);
  
  return (
    <VisualizationSection className="bg-neutral-800/30 rounded-lg p-6">
      <h3 className="text-lg font-bold text-teal-400 mb-4">Centroid Property</h3>
      <p className="text-sm text-gray-300 mb-4">
        With an intercept, the least squares line passes through the mean point (x̄, ȳ).
      </p>
      <svg ref={vizRef} className="w-full max-w-md mx-auto" />
    </VisualizationSection>
  );
});

// Residual Analysis
const ResidualAnalysis = React.memo(function ResidualAnalysis({ data, regression }) {
  const vizRef = useRef(null);
  
  useEffect(() => {
    if (!vizRef.current) return;
    
    const width = 300;
    const height = 200;
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    
    // Clear previous
    d3.select(vizRef.current).selectAll("*").remove();
    
    const svg = d3.select(vizRef.current)
      .attr("viewBox", `0 0 ${width} ${height}`);
    
    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);
    
    // Calculate residuals
    const residuals = data.map(d => ({
      x: d.x,
      residual: d.y - (regression.b0 + regression.b1 * d.x)
    }));
    
    // Scales
    const xScale = d3.scaleLinear()
      .domain(d3.extent(data, d => d.x))
      .range([0, innerWidth]);
    
    const yScale = d3.scaleLinear()
      .domain([-4, 4])
      .range([innerHeight, 0]);
    
    // Axes
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).ticks(5))
      .style("color", "#bac9da");
    
    g.append("g")
      .call(d3.axisLeft(yScale).ticks(5))
      .style("color", "#bac9da");
    
    // Zero line
    g.append("line")
      .attr("x1", 0)
      .attr("y1", yScale(0))
      .attr("x2", innerWidth)
      .attr("y2", yScale(0))
      .attr("stroke", "#666")
      .attr("stroke-dasharray", "3,3");
    
    // Plot residuals
    g.selectAll(".residual-point")
      .data(residuals)
      .enter()
      .append("circle")
      .attr("cx", d => xScale(d.x))
      .attr("cy", d => yScale(d.residual))
      .attr("r", 3)
      .attr("fill", d => d.residual > 0 ? "#3b82f6" : "#ef4444")
      .style("opacity", 0.8);
    
  }, [data, regression]);
  
  return (
    <VisualizationSection className="bg-neutral-800/30 rounded-lg p-6">
      <h3 className="text-lg font-bold text-teal-400 mb-4">Residuals for the least-squares fit</h3>
      <p className="text-sm text-gray-300 mb-4">
        Look for a curve or a fan shape. Either can signal a problem with the linear model.
      </p>
      <svg ref={vizRef} className="w-full max-w-md mx-auto" />
      <div className="mt-2 text-xs text-gray-400">
        The residuals sum to zero because the fit includes an intercept.
      </div>
    </VisualizationSection>
  );
});

// Main Component
export default function SimpleLinearRegression() {
  const [showWorkedExample, setShowWorkedExample] = useState(false);
  const [showWhySquared, setShowWhySquared] = useState(false);
  
  return (
    <VisualizationContainer className={styles.shell}
      title="7.2 Simple Linear Regression"
      description="Learn how to find the line that best fits your data using the least squares method"
    >
      <div className="space-y-8">
        <BackToHub chapter={7} />
        
        <LineComparisonDemo />
        <RegressionIntroduction />
        <MathematicalFramework />

        {/* Why Squared Errors Section */}
        <VisualizationSection className="bg-neutral-800/30 rounded-lg p-6">
          <h3 className="text-xl font-bold text-purple-400 mb-4">
            Why Use Squared Errors?
          </h3>
          <button
            onClick={() => setShowWhySquared(!showWhySquared)}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 flex items-center gap-2 mb-4 ${
              showWhySquared
                ? 'bg-purple-600 text-white shadow-md ring-2 ring-purple-500/50'
                : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600 hover:text-white'
            }`}
          >
            {showWhySquared ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {showWhySquared ? 'Hide' : 'Show'} Comparison
          </button>
          
          <AnimatePresence>
            {showWhySquared && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <WhySquaredErrors />
              </motion.div>
            )}
          </AnimatePresence>
        </VisualizationSection>
        
        {/* Worked Example Section */}
        <VisualizationSection className="bg-gradient-to-br from-neutral-800/50 to-neutral-900/50 rounded-lg p-6 border border-neutral-700/50">
          <h3 className="text-xl font-bold text-purple-400 mb-4">
            Worked Example: Fuel Efficiency Data
          </h3>
          <button
            onClick={() => setShowWorkedExample(!showWorkedExample)}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 flex items-center gap-2 mb-4 ${
              showWorkedExample
                ? 'bg-purple-600 text-white shadow-md ring-2 ring-purple-500/50'
                : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600 hover:text-white'
            }`}
          >
            {showWorkedExample ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {showWorkedExample ? 'Hide' : 'Show'} Calculations
          </button>
          
          <AnimatePresence>
            {showWorkedExample && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <WorkedExample />
              </motion.div>
            )}
          </AnimatePresence>
        </VisualizationSection>
        
        {/* Key Insights Section */}
        <div className="grid md:grid-cols-2 gap-6">
          <CentroidProperty />
          <ResidualAnalysis data={fuelData} regression={optimalRegression} />
        </div>
      </div>
    </VisualizationContainer>
  );
}
