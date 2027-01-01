import Link from 'next/link';
import { VisualizationContainer } from '../ui/VisualizationContainer';

export default function ConfidenceInterval() {
  return (
    <VisualizationContainer title="What does 95% confidence mean?">
      <p className="leading-relaxed text-neutral-200">
        Imagine repeating the same sampling procedure many times, each time building a new interval.
        Under the model assumptions, a 95% procedure captures the fixed population mean in about 95% of those intervals.
      </p>
      <p className="leading-relaxed text-neutral-200">
        Suppose 100 independent measurements from a normal population average 50 mm.
        With a known population standard deviation of 15 mm, the standard error is 15 / √100 = 1.5 mm.
        The 95% interval is approximately 50 ± 1.96 × 1.5, or <strong>47.06 to 52.94 mm</strong>.
        What would change if you estimated the standard deviation from the sample?
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-teal-300 underline underline-offset-4">
        <Link prefetch={false} href="/chapter5/confidence-intervals-known">Known standard deviation</Link>
        <Link prefetch={false} href="/chapter5/confidence-intervals-unknown">Estimated standard deviation</Link>
        <Link prefetch={false} href="/chapter5/confidence-intervals-practice">Practise choosing an interval</Link>
      </div>
    </VisualizationContainer>
  );
}
