import { getDictionary } from '../../../get-dictionary';
import { buildPageMetadata } from '../../../lib/metadata';

export async function generateMetadata({ params }) {
    const { lang } = await params;
    const dict = await getDictionary(lang);
    return buildPageMetadata({
        lang,
        path: '/privacy/',
        title: dict.privacyPage.title,
        description: dict.privacyPage.subtitle,
    });
}

export default async function PrivacyPage({ params }) {
    const { lang } = await params;
    const dict = await getDictionary(lang);
    const t = dict.privacyPage;

    return (
        <>
            <section className="page-header">
                <div className="container">
                    <h1 className="page-title">{t.title}</h1>
                    <p className="page-subtitle">{t.subtitle}</p>
                </div>
            </section>

            <section className="section">
                <div className="container">
                    <div className="terms-content privacy-content">
                        <p className="privacy-updated">{t.updated}</p>
                        <p className="mb-4">{t.intro}</p>
                        {t.sections.map((section) => (
                            <div className="terms-section mb-6" key={section.title}>
                                <h2>{section.title}</h2>
                                {section.paragraphs.map((paragraph) => (
                                    <p key={paragraph}>{paragraph}</p>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </>
    );
}
