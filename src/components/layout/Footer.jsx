import Link from 'next/link';

const links = [
  ['/progress', 'Your progress'],
  ['/about', 'About'],
  ['/prerequisites', 'Prerequisites'],
  ['/resources/study-tips', 'Study tips'],
  ['/academic-integrity', 'Academic integrity'],
  ['/terms', 'Terms of use'],
];

export function Footer() {
  return (
    <footer className="relative mt-auto border-t border-neutral-800 bg-neutral-900">
      <nav
        aria-label="Student resources and policies"
        className="mx-auto grid max-w-5xl grid-cols-2 gap-x-3 px-4 py-3 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-6"
      >
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className="flex min-h-11 w-fit items-center rounded text-sm text-neutral-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400"
          >
            {label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
