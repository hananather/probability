"use client";
import React from "react";
import { useRouter } from 'next/navigation';
import ChapterHub from "../shared/ChapterHub";
import { motion } from "framer-motion";
import { Card } from "../ui/card";
import SamplingAnimation from "./SamplingAnimation";
import { useMathJax } from "../../hooks/useMathJax";
import { 
  BarChart, TrendingUp, Activity, PieChart,
  Calculator, Sigma, LineChart, GitBranch, Sparkles
} from 'lucide-react';

/**
 * Key concepts card displaying the fundamental statistical concepts covered in Chapter 4.
 * Uses MathJax for LaTeX rendering of mathematical notation.
 * 
 * @component
 * @returns {JSX.Element} Card component with animated concept items
 */
const KeyConceptsCard = React.memo(() => {
  const concepts = [
    { term: "Central Tendency", definition: "Mean, median, and mode", latex: "\\bar{x}, \\tilde{x}" },
    { term: "Variability", definition: "Variance and standard deviation", latex: "s^2, s" },
    { term: "Distributions", definition: "A cumulative distribution gives the probability that a value is at or below a chosen threshold.", latex: "F(x) = P(X \\le x)" },
    {
      term: "Central limit theorem",
      definition: "For independent draws from one population with finite, positive variance, the standardized sample mean approaches a normal distribution as the sample grows.",
      latex: "\\frac{\\sqrt{n}(\\bar{X}-\\mu)}{\\sigma} \\xrightarrow{d} N(0,1)"
    },
  ];
  
  const contentRef = useMathJax([concepts]);

  return (
    <Card ref={contentRef} className="mb-8 p-6 bg-gradient-to-br from-gray-900/50 to-gray-800/50 border-gray-700/50">
      <h3 className="text-xl font-bold text-white mb-4">Key Concepts</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {concepts.map((concept, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50"
          >
            <div className="flex flex-col space-y-2">
              <div>
                <h4 className="font-semibold text-white">{concept.term}</h4>
                <p className="text-sm text-gray-400">{concept.definition}</p>
              </div>
              <div className="text-lg font-mono text-purple-400 overflow-x-auto">
                <span dangerouslySetInnerHTML={{ __html: `\\(${concept.latex}\\)` }} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </Card>
  );
});

KeyConceptsCard.displayName = 'KeyConceptsCard';

// Chapter 4 section configuration - NEW ORGANIZATION
const CHAPTER_4_SECTIONS = [
  {
    id: 'formula-builder',
    title: 'Interactive Formula Builder',
    subtitle: 'Build formulas step-by-step',
    description: 'Build descriptive statistics formulas interactively. Click on each part to understand why it\'s there and how it works.',
    icon: Sparkles,
    difficulty: 'Beginner',
    estimatedTime: '20 min',
    prerequisites: [],
    learningGoals: [
      'Sample mean x̄ = Σx/n',
      'Sample variance s² formula',
      'Standard error SE = σ/√n',
      'Understand formula structure through interaction'
    ],
    route: '/chapter4/formula-builder',
    color: '#ec4899',
    question: "How do descriptive statistics formulas really work?",
    preview: "Interactive formula construction"
  },
  {
    id: 'introduction',
    title: '4.1 Introduction to Descriptive Statistics',
    subtitle: 'Understanding data summarization',
    description: 'Learn what descriptive statistics are, why we need them, and the types of data we work with.',
    icon: Calculator,
    difficulty: 'Beginner',
    estimatedTime: '20 min',
    prerequisites: [],
    learningGoals: [
      'What are descriptive statistics?',
      'Categorical vs numerical data',
      'Why summarize data?',
      'Overview of statistical measures'
    ],
    route: '/chapter4/introduction',
    color: '#10b981',
    question: "What are descriptive statistics and why do we need them?",
    preview: "Introduction to data summarization"
  },
  {
    id: 'central-tendency',
    title: '4.2 Measures of Central Tendency',
    subtitle: 'Mean, median, and mode',
    description: 'Master the three fundamental measures that describe the center of your data.',
    icon: Calculator,
    difficulty: 'Beginner',
    estimatedTime: '45 min',
    prerequisites: ['introduction'],
    learningGoals: [
      'Calculate mean, median, and mode',
      'When to use each measure',
      'Handle skewed distributions',
      'Work with real datasets'
    ],
    route: '/chapter4/central-tendency',
    color: '#8b5cf6',
    question: "What single number best represents your data?",
    preview: "Interactive statistics calculator"
  },
  {
    id: 'variability',
    title: '4.3 Measures of Variability',
    subtitle: 'Variance and standard deviation',
    description: 'Understand how spread out your data is with range, variance, and standard deviation.',
    icon: Activity,
    difficulty: 'Intermediate',
    estimatedTime: '40 min',
    prerequisites: ['central-tendency'],
    learningGoals: [
      'Calculate range and IQR',
      'Understand variance and standard deviation',
      'Coefficient of variation',
      'Interpret data spread'
    ],
    route: '/chapter4/variability',
    color: '#f59e0b',
    question: "How spread out is your data?",
    preview: "Variability and dispersion measures"
  },
  {
    id: 'exploratory-data-analysis',
    title: '4.4 Exploratory Data Analysis',
    subtitle: 'Visualizing data patterns',
    description: 'Master the essential visualization techniques: histograms, boxplots, scatter plots, and more.',
    icon: BarChart,
    difficulty: 'Intermediate',
    estimatedTime: '60 min',
    prerequisites: ['variability'],
    learningGoals: [
      'Create and interpret histograms',
      'Master boxplots and five-number summary',
      'Explore relationships with scatter plots',
      'Choose the right visualization'
    ],
    route: '/chapter4/exploratory-data-analysis',
    color: '#6366f1',
    question: "How can we visualize entire datasets at once?",
    preview: "Complete data visualization toolkit"
  },
  {
    id: 'sampling-distributions',
    title: '4.5 Introduction to Sampling Distributions',
    subtitle: 'From samples to populations',
    description: 'Discover how sample statistics behave when we repeatedly sample from a population.',
    icon: TrendingUp,
    difficulty: 'Intermediate',
    estimatedTime: '35 min',
    prerequisites: ['exploratory-data-analysis'],
    learningGoals: [
      'Population vs sample concepts',
      'Sampling variability',
      'Distribution of sample means',
      'Standard error fundamentals'
    ],
    route: '/chapter4/sampling-distributions',
    color: '#3b82f6',
    question: "What happens when we take many samples?",
    preview: "Sampling distribution simulator"
  },
  {
    id: 'central-limit-theorem',
    title: '4.6 Central Limit Theorem',
    subtitle: "When sample means look normal",
    description: 'Compare sampling distributions as the sample grows. See why skewed populations can require larger samples for a normal approximation.',
    icon: Activity,
    difficulty: 'Intermediate',
    estimatedTime: '30 min',
    prerequisites: ['sampling-distributions'],
    learningGoals: [
      'Understand the CLT statement',
      'See CLT in action with simulations',
      'Apply CLT to real problems',
      'Identify when a normal approximation is reasonable'
    ],
    route: '/chapter4/central-limit-theorem',
    color: '#3b82f6',
    question: "When is a normal approximation useful?",
    preview: "CLT interactive demonstration"
  },
  {
    id: 'advanced-distributions',
    title: '4.7 Advanced Distributions',
    subtitle: 't, F, and chi-square distributions',
    description: 'When population parameters are unknown, meet the distributions needed for real-world inference.',
    icon: GitBranch,
    difficulty: 'Advanced',
    estimatedTime: '50 min',
    prerequisites: ['central-limit-theorem'],
    learningGoals: [
      't-distribution for small samples',
      'F-distribution for variance ratios',
      'Chi-square for categorical data',
      'Apply to hypothesis testing'
    ],
    route: '/chapter4/advanced-distributions',
    color: '#dc2626',
    question: "What if we don't know the population parameters?",
    preview: "Advanced distribution explorers"
  }
];

/**
 * Main hub component for Chapter 4: Descriptive Statistics & Sampling Distributions.
 * Provides navigation to all sections with progress tracking and interactive visualizations.
 * 
 * Features:
 * - Interactive sampling animation demonstrating CLT
 * - Key concepts overview with LaTeX rendering
 * - Section navigation with progress tracking
 * - Responsive design with smooth animations
 * 
 * @component
 * @returns {JSX.Element} Complete chapter hub interface
 */
export default function DescriptiveStatisticsHub() {
  const router = useRouter();

  /**
   * Navigate to the selected section
   * @param {Object} section - Section configuration object
   */
  const handleSectionClick = (section) => {
    if (section?.route) {
      router.push(section.route);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-white mb-2">
            Chapter 4: Descriptive Statistics & Sampling Distributions
          </h1>
          <p className="text-xl text-gray-400">
            How much can an average change from one sample to the next?
          </p>
        </motion.div>

        <SamplingAnimation />
        <KeyConceptsCard />

        {/* Introduction Card */}
        <Card className="mb-8 p-6 bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-700/50">
          <h2 className="text-2xl font-bold text-white mb-3">From Data to Understanding</h2>
          <p className="text-gray-300">
            A mean tells you where a sample is centred. The spread tells you how much individual values vary.
            To judge how precisely the sample mean estimates the population mean, consider how the mean itself varies across samples.
          </p>
        </Card>

        {/* Chapter Hub */}
        <ChapterHub
          chapterNumber={4}
          chapterTitle="Descriptive Statistics"
          chapterSubtitle="Data analysis fundamentals"
          sections={CHAPTER_4_SECTIONS}
          storageKey="descriptiveStatsProgress"
          progressVariant="purple"
          onSectionClick={handleSectionClick}
          hideHeader={true}
        />

      </div>
    </div>
  );
}