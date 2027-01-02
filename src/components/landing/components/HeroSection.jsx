'use client';

import { memo } from 'react';
import Image from 'next/image';

function HeroSection() {
  return (
    <header className="lab-head">
      <h1>
        <Image src="/probability.svg" alt="" width={50} height={50} unoptimized />
        <span>Probability Lab</span>
      </h1>
      <p>Learn to reason about uncertainty by testing your ideas against data.</p>
    </header>
  );
}

export default memo(HeroSection);
