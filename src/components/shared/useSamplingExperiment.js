'use client';

import { useEffect, useId, useRef, useState } from 'react';
import * as d3 from '@/utils/d3-utils';
import jStat from 'jstat';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const bins = 20;
const histogram = d3.histogram().domain([0, 1]).thresholds(d3.range(1, bins).map(i => i / bins));
const palette = ['#f59e42', '#38bdf8', '#f472b6', '#a3e635', '#facc15'];
const populationBase = 195;
const histogramBase = 580;
const duration = 950;
const stagger = 210;

function preparePlot(element, width, alpha, beta, mean, sem) {
  const svg = d3.select(element).attr('viewBox', `0 0 ${width} 635`);
  svg.selectAll('*').remove();
  const x = d3.scaleLinear().domain([0, 1]).range([24, width - 24]);
  const label = (text, y) => svg.append('text').attr('x', 18).attr('y', y)
    .attr('fill', '#e5e7eb').attr('font-size', 13).attr('font-weight', 600).text(text);
  label('Original Beta distribution', 25);
  label('Sample means', 247);
  svg.append('g').attr('transform', `translate(0,${histogramBase})`)
    .call(d3.axisBottom(x).ticks(width < 400 ? 5 : 10)).attr('color', '#d1d5db').attr('font-size', 12);
  label('Sample mean', 625).attr('x', width / 2).attr('text-anchor', 'middle');

  // Midpoints avoid infinite endpoint densities for Beta parameters below one.
  const points = d3.range(400).map(i => (i + 0.5) / 400);
  const density = points.map(t => jStat.beta.pdf(t, alpha, beta));
  const y = d3.scaleLinear().domain([0, d3.max(density)]).range([populationBase, 42]);
  const area = d3.area().x((d, i) => x(points[i])).y0(populationBase).y1(d => y(d));
  svg.append('path').datum(density).attr('d', area).attr('fill', '#60a5fa').attr('fill-opacity', 0.2)
    .attr('stroke', '#60a5fa').attr('stroke-width', 2);

  const normal = points.map(t => jStat.normal.pdf(t, mean, sem));
  const normalPeak = jStat.normal.pdf(mean, mean, sem);
  const columns = svg.append('g').attr('class', 'histogram');
  const overlay = svg.append('path').attr('class', 'normal-overlay').attr('stroke', '#fbbf24')
    .attr('fill', 'none').attr('stroke-width', 2.5).attr('stroke-dasharray', '8 4');
  const marker = svg.append('line').attr('stroke', '#f8fafc').attr('stroke-dasharray', '4 4')
    .attr('y1', 271).attr('y2', histogramBase);
  const particles = svg.append('g').attr('class', 'samples');
  return {
    x, particles,
    update(means, average, showNorm) {
      const data = means.length ? histogram(means) : [];
      // A bar's area is its observed probability, on the normal curve's density scale.
      const height = bin => bin.length / (means.length * (bin.x1 - bin.x0));
      const peak = Math.max(normalPeak, d3.max(data, height) || 0);
      const scale = d3.scaleLinear().domain([0, peak]).range([histogramBase, 274]);
      const bars = columns.selectAll('.bar').data(data).join(enter => {
        const group = enter.append('g').attr('class', 'bar');
        group.append('rect').attr('fill', '#14b8a6').attr('opacity', 0.75);
        group.append('text').attr('fill', '#f8fafc').attr('font-size', 11).attr('text-anchor', 'middle');
        group.append('title');
        return group;
      });
      bars.select('rect').attr('x', d => x(d.x0)).attr('width', d => x(d.x1) - x(d.x0))
        .attr('y', d => scale(height(d))).attr('height', d => histogramBase - scale(height(d)))
        .attr('stroke', '#0a0a0a');
      const percent = d => `${Math.round(100 * d.length / means.length)}%`;
      bars.select('text').attr('x', d => x((d.x0 + d.x1) / 2))
        .attr('y', d => scale(height(d)) - 5)
        .text(d => d.length && x(d.x1) - x(d.x0) > 27 ? percent(d) : '');
      bars.select('title').text(d => `${d.x0}–${d.x1}: ${d.length} (${percent(d)})`);
      overlay.attr('display', showNorm ? null : 'none').attr('d',
        d3.line().x((d, i) => x(points[i])).y(d => scale(d))(normal));
      marker.attr('display', means.length ? null : 'none').attr('x1', x(average)).attr('x2', x(average));
    },
  };
}

export function useSamplingExperiment(onSampleCountChange) {
  const id = useId();
  const svgRef = useRef(null);
  const plot = useRef(null);
  const frame = useRef(null);
  const reduced = useReducedMotion();
  const finish = useRef(null);
  const [width, setWidth] = useState(600);
  const [alpha, updateAlpha] = useState(2);
  const [beta, updateBeta] = useState(5);
  const [n, updateSize] = useState(10);
  const [draws, setDraws] = useState(10);
  const [showNorm, setShowNorm] = useState(true);
  const [counts, setCounts] = useState([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const theoreticalMean = alpha / (alpha + beta);
  const theoreticalSEM = Math.sqrt(alpha * beta / ((alpha + beta) ** 2 * (alpha + beta + 1) * n));
  const sampleMean = d3.mean(counts) ?? 0;
  const sampleSD = d3.deviation(counts);

  useEffect(() => {
    if (reduced) finish.current?.();
  }, [reduced]);
  useEffect(() => { onSampleCountChange?.(counts.length); }, [counts.length, onSampleCountChange]);
  useEffect(() => {
    const svg = svgRef.current;
    const resize = () => setWidth(Math.max(260, Math.round(svg.getBoundingClientRect().width)));
    resize();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    observer?.observe(svg);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    plot.current = preparePlot(svgRef.current, width, alpha, beta, theoreticalMean, theoreticalSEM);
  }, [width, alpha, beta, theoreticalMean, theoreticalSEM]);
  useEffect(() => {
    plot.current.update(counts, sampleMean, showNorm);
  }, [counts, sampleMean, showNorm, width, alpha, beta, theoreticalMean, theoreticalSEM]);

  function handleReset() {
    cancelAnimationFrame(frame.current);
    frame.current = null;
    finish.current = null;
    plot.current?.particles.selectAll('*').remove();
    setCounts([]);
    setIsAnimating(false);
  }

  function dropSamples() {
    if (frame.current !== null) return;
    const samples = Array.from({ length: draws }, () => Array.from({ length: n }, () => jStat.beta.sample(alpha, beta)));
    const means = samples.map(values => d3.mean(values));
    if (reduced) {
      setCounts(previous => previous.concat(means));
      return;
    }

    // Bound the number of moving points while retaining every simulated mean.
    const batch = Math.ceil(draws / 10);
    const examples = means.filter((_, i) => i % batch === 0);
    let start;
    let published = 0;
    setIsAnimating(true);
    finish.current = () => {
      cancelAnimationFrame(frame.current);
      frame.current = null;
      finish.current = null;
      plot.current.particles.selectAll('*').remove();
      const remaining = means.slice(published);
      if (remaining.length) setCounts(previous => previous.concat(remaining));
      setIsAnimating(false);
    };
    function animate(time) {
      start ??= time;
      const elapsed = time - start;
      const { particles, x } = plot.current;
      const visible = [];
      let finished = 0;
      examples.forEach((mean, i) => {
        const progress = (elapsed - stagger * i) / duration;
        if (progress >= 1) { finished++; return; }
        if (progress < 0) return;
        const blend = Math.min(1, Math.max(0, (progress - 0.25) * 3));
        const y = populationBase + (histogramBase - populationBase) * progress ** 2;
        samples[i * batch].forEach((value, j) => {
          if (blend === 1 && j > 0) return;
          visible.push({ x: x(value + (mean - value) * blend), y, color: blend === 1 ? '#fb923c' : palette[j % palette.length] });
        });
      });
      particles.selectAll('circle').data(visible).join('circle').attr('r', 4)
        .attr('cx', d => d.x).attr('cy', d => d.y).attr('fill', d => d.color);
      const total = Math.min(draws, finished * batch);
      if (total > published) {
        const landed = means.slice(published, total);
        published = total;
        setCounts(previous => previous.concat(landed));
      }
      if (total === draws) finish.current();
      else frame.current = requestAnimationFrame(animate);
    }
    frame.current = requestAnimationFrame(animate);
  }

  function changePopulation(setter) {
    return value => { handleReset(); setter(value); };
  }

  return {
    id, svgRef, alpha, beta, n, draws, showNorm, isAnimating, counts, theoreticalMean, theoreticalSEM,
    sampleMean, sampleSD, setAlpha: changePopulation(updateAlpha), setBeta: changePopulation(updateBeta),
    setN: changePopulation(updateSize), setDraws, setShowNorm, dropSamples, handleReset,
    showBatchNote: !reduced && draws > 10,
  };
}
