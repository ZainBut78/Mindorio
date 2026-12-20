import type { JsonLd as JsonLdData } from '@mindorio/seo';
import { serializeJsonLd } from '@mindorio/seo';

export function JsonLd({ data }: { data: JsonLdData | JsonLdData[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
