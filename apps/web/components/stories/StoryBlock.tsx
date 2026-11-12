'use client';

import Link from 'next/link';

type Props = {
  title: string;
  body: string;
  indicatorCode: string;
};

export function StoryBlock({ title, body, indicatorCode }: Props) {
  return (
    <section className="my-10 border-l-2 border-cyan pl-4">
      <h2 className="font-heading text-xl">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#A8B5C7]">{body}</p>
      <Link
        href={`/atlas?indicator=${indicatorCode}&period=2020`}
        className="mt-3 inline-block text-xs text-cyan hover:underline"
      >
        Explore on the map →
      </Link>
    </section>
  );
}
