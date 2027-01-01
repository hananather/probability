"use client";
/*
  Overview page - Introduction to probability concepts
  Shows key concepts with interactive demonstrations
*/
import "katex/dist/katex.min.css";
import Probability from "../../content/probability.mdx";

export default function OverviewPage() {
  return (
    <div className="space-y-8 [&_.katex-display]:overflow-x-auto [&_.katex-display]:py-1">
      <Probability />
    </div>
  );
}