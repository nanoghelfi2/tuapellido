import { JsonLd } from "@/components/seo/JsonLd";
import { getRecentlyIndexedDossiers } from "@/lib/dossier";
import { buildHomeJsonLd } from "@/lib/rules/seo";
import { HomeHero } from "@/modules/search/main/HomeHero";

export const revalidate = 3600;

export default async function HomePage() {
  const recentlyIndexed = await getRecentlyIndexedDossiers(6);

  return (
    <>
      <JsonLd data={buildHomeJsonLd()} />
      <HomeHero recentlyIndexed={recentlyIndexed} />
    </>
  );
}
