"use client";

export default function ConceptSection({ id, title, description, children }) {
  return (
    <section className="mb-8">
      <h2 id={id} className="scroll-mt-20 lg:scroll-mt-28 text-2xl font-semibold mb-4">{title}</h2>
      {description && <div className="mb-4">{description}</div>}
      {children}
    </section>
  );
}
