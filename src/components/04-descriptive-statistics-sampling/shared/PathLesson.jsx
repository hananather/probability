'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PathLesson({ load, onBack }) {
  const backButton = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  // Show the controls as soon as the selected module arrives. Back stays usable
  // during the request, and a response from a previous visit cannot reopen it.
  useEffect(() => {
    let current = true;
    load().then(
      module => { if (current) setResult({ Lesson: module.default }); },
      () => { if (current) setResult({ failed: true }); },
    );
    return () => { current = false; };
  }, [load, attempt]);

  function retry() {
    backButton.current?.focus();
    setResult(null);
    setAttempt(value => value + 1);
  }

  const Lesson = result?.Lesson;
  return (
    <div>
      <Button ref={backButton} autoFocus onClick={onBack} variant="outline" size="sm" className="mb-4 flex min-h-11 items-center gap-2">
        <ChevronLeft className="h-4 w-4" />
        Back to Learning Paths
      </Button>
      {!result && <p role="status" className="py-6 text-neutral-300">Loading lesson…</p>}
      {result?.failed && (
        <div>
          <p role="alert" className="mb-3">The lesson couldn’t load. Check your connection and try again.</p>
          <Button onClick={retry}>Try again</Button>
        </div>
      )}
      {Lesson && <Lesson onBack={onBack} />}
    </div>
  );
}
