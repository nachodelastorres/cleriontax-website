import { getTranslations, setRequestLocale } from 'next-intl/server';
import HeroInicio from "@/components/inicio/HeroInicio";
import CintaRenta from "@/components/campana/CintaRenta";
import ElijeTuCaso from "@/components/inicio/ElijeTuCaso";
import Perfiles from "@/components/inicio/Perfiles";
import Tarifas from "@/components/precios/Tarifas";
import MetodoDiagrama from "@/components/inicio/MetodoDiagrama";
import InformeEjemplo from "@/components/inicio/InformeEjemplo";
import PreguntasInicio from "@/components/inicio/PreguntasInicio";
import UltimasPublicaciones from "@/components/inicio/UltimasPublicaciones";
import BloqueAccion from "@/components/cta/BloqueAccion";
import { generateBreadcrumbSchema, generateWebPageSchema } from "@/lib/schemas";
import { SITE_URL, getAlternates, canonicalFor, type Locale } from "@/lib/site";
import { metaPagina, recortar } from "@/lib/seo";
import { hoyEnEspana } from "@/lib/campanaRenta";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'seo.home' });
  return metaPagina({ locale, titulo: t('title'), descripcion: t('description') });
}

/**
 * Home.
 *
 * Primero qué hacemos y qué se recibe; después, que quien llega señale su
 * caso; y a partir de ahí quién es, cómo trabajamos y qué entregamos. Cada
 * sección tiene una composición distinta: tres columnas, rejilla, índice,
 * figura, documento, acordeón y lista asimétrica.
 */
export default async function Home({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'seo.home' });
  const tCierre = await getTranslations({ locale, namespace: 'inicio.cierre' });

  const breadcrumbSchema = generateBreadcrumbSchema({
    locale: locale as Locale,
    path: `/${locale}`,
    baseUrl: SITE_URL
  });

  const webpageSchema = generateWebPageSchema({
    locale: locale as Locale,
    title: t('title'),
    description: t('description'),
    url: canonicalFor(locale as Locale),
    breadcrumb: breadcrumbSchema,
    baseUrl: SITE_URL
  });

  return (
    <>
      <script
        id="breadcrumb-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        id="webpage-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webpageSchema) }}
      />

      <HeroInicio locale={locale} />
      <CintaRenta hoyInicial={hoyEnEspana()} />
      <ElijeTuCaso locale={locale} />
      <Perfiles locale={locale} />
      <MetodoDiagrama locale={locale} />
      <Tarifas locale={locale} fondo="papel" resumida />
      <InformeEjemplo locale={locale} />
      <PreguntasInicio locale={locale} />
      <UltimasPublicaciones locale={locale} />
      <BloqueAccion
        temperatura="templado"
        titulo={tCierre('titulo')}
        apoyo={tCierre('apoyo')}
        accion={{ texto: tCierre('accion'), href: '/contacto' }}
        secundaria={{ texto: tCierre('secundaria'), href: '/precios' }}
      />
    </>
  );
}
