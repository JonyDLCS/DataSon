import { redirect } from 'next/navigation';

export default function Home() {
  redirect('/atlas?indicator=population_density&period=2020');
}
