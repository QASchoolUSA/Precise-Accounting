import Link from 'next/link';
import LanguageSwitcher from './LanguageSwitcher';
import CookieSettingsButton from './CookieSettingsButton';

export default function Footer({ lang, dict }) {
    return (
        <footer className="footer">
            <div className="container footer-inner">
                <span className="footer-brand">
                    Precise Accounting
                </span>
                <LanguageSwitcher />
                <nav className="footer-legal" aria-label={dict.legalNav}>
                    <Link href={`/${lang}/privacy/`}>{dict.privacy}</Link>
                    <Link href={`/${lang}/terms/`}>{dict.terms}</Link>
                    <CookieSettingsButton className="footer-legal-btn" label={dict.cookieSettings} />
                    <CookieSettingsButton className="footer-legal-btn" label={dict.doNotSell} />
                </nav>
                <p>{dict.rights}</p>
            </div>
        </footer>
    );
}
