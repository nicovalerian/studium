import { AskThePage } from '@/components/landing/ask-the-page';
import { SiteHeader } from '@/components/landing/site-header';

export function Hero() {
  return (
    <section className="overflow-hidden bg-marker-yellow text-warm-900">
      <SiteHeader />
      <AskThePage />
    </section>
  );
}
