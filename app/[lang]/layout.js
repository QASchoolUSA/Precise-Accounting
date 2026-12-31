import { getDictionary } from '../../get-dictionary';
import { buildPageMetadata, buildSitewideJsonLd } from '../../lib/metadata';
import { siteConfig } from '../../lib/site';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import AndroidScaler from '../../components/AndroidScaler';
import JsonLd from '../../components/JsonLd';
import CookieConsent from '../../components/CookieConsent';
import MetaPixel from '../../components/MetaPixel';
import '../globals.css';

export async function generateMetadata({ params }) {
    const { lang } = await params;
    const dict = await getDictionary(lang);
    const page = buildPageMetadata({
        lang,
        path: '/',
        title: dict.metadata.title,
        description: dict.metadata.description,
    });

    const verification = {};
    if (siteConfig.verification?.google) {
        verification.google = siteConfig.verification.google;
    }
    if (siteConfig.verification?.bing) {
        verification.other = { 'msvalidate.01': siteConfig.verification.bing };
    }

    return {
        metadataBase: new URL(siteConfig.url),
        ...page,
        title: {
            default: dict.metadata.title,
            template: `%s | ${siteConfig.name}`,
        },
        openGraph: {
            ...page.openGraph,
            title: dict.metadata.title,
        },
        twitter: {
            ...page.twitter,
            title: dict.metadata.title,
        },
        ...(Object.keys(verification).length > 0 ? { verification } : {}),
    };
}

export async function generateStaticParams() {
    return [{ lang: 'en' }, { lang: 'ru' }];
}

export default async function RootLayout({ children, params }) {
    const { lang } = await params;
    const dict = await getDictionary(lang);
    const sitewideJsonLd = buildSitewideJsonLd(lang);

    return (
        <html lang={lang}>
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
                <JsonLd data={sitewideJsonLd} />
            </head>
            <body>
                <AndroidScaler />
                <div id="app">
                    <Header lang={lang} dict={dict.navigation} />
                    <main>{children}</main>
                    <Footer lang={lang} dict={dict.footer} />
                </div>
                <CookieConsent lang={lang} dict={dict.cookieConsent} />
                <MetaPixel />
            </body>
        </html>
    );
}
