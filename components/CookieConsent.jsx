'use client';

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
    CONSENT_EVENT,
    OPEN_COOKIE_SETTINGS_EVENT,
    isGlobalPrivacyControlEnabled,
    readConsent,
    writeConsent,
} from '../lib/consent';

function subscribeConsent(onStoreChange) {
    window.addEventListener(CONSENT_EVENT, onStoreChange);
    window.addEventListener('storage', onStoreChange);
    return () => {
        window.removeEventListener(CONSENT_EVENT, onStoreChange);
        window.removeEventListener('storage', onStoreChange);
    };
}

function getConsentSnapshot() {
    return JSON.stringify({
        stored: readConsent(),
        gpc: isGlobalPrivacyControlEnabled(),
    });
}

function getServerConsentSnapshot() {
    return 'ssr';
}

export default function CookieConsent({ lang, dict }) {
    const titleId = useId();
    const panelTitleId = useId();
    const marketingId = useId();
    const dialogRef = useRef(null);
    const bannerRef = useRef(null);
    const customizeButtonRef = useRef(null);
    const previouslyFocused = useRef(null);
    const restoreCustomizeFocus = useRef(false);

    const snapshot = useSyncExternalStore(
        subscribeConsent,
        getConsentSnapshot,
        getServerConsentSnapshot
    );

    const hydrated = snapshot !== 'ssr';
    const parsed = hydrated ? JSON.parse(snapshot) : { stored: null, gpc: false };
    const stored = parsed.stored;
    const gpc = parsed.gpc === true;

    const [panelOpen, setPanelOpen] = useState(false);
    const [draftMarketing, setDraftMarketing] = useState(false);
    const [noticeDismissed, setNoticeDismissed] = useState(false);
    const bannerVisible = hydrated && !stored && !gpc && !panelOpen;
    const noticeVisible = hydrated && gpc && !noticeDismissed && !panelOpen;

    useEffect(() => {
        document.body.classList.toggle('cookie-banner-open', bannerVisible);
        if (!bannerVisible) {
            document.body.style.removeProperty('--cookie-banner-height');
            return undefined;
        }

        const banner = bannerRef.current;
        const updateHeight = () => {
            const height = banner?.getBoundingClientRect().height || 0;
            document.body.style.setProperty('--cookie-banner-height', `${Math.ceil(height)}px`);
        };

        updateHeight();
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(updateHeight) : null;
        if (banner && observer) {
            observer.observe(banner);
        }

        return () => {
            observer?.disconnect();
            document.body.classList.remove('cookie-banner-open');
            document.body.style.removeProperty('--cookie-banner-height');
        };
    }, [bannerVisible]);

    const persistChoice = useCallback((nextMarketing) => {
        const honoredGpc = isGlobalPrivacyControlEnabled();
        writeConsent({
            marketing: honoredGpc ? false : nextMarketing === true,
            gpcHonored: honoredGpc,
        });
        setPanelOpen(false);
    }, []);

    useEffect(() => {
        if (!hydrated || !gpc) {
            return;
        }
        if (!stored || stored.marketing) {
            writeConsent({ marketing: false, gpcHonored: true });
        }
    }, [hydrated, gpc, stored]);

    useEffect(() => {
        const openPanel = () => {
            const current = readConsent();
            setDraftMarketing(isGlobalPrivacyControlEnabled() ? false : current?.marketing === true);
            setPanelOpen(true);
            setNoticeDismissed(true);
        };

        window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, openPanel);
        return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, openPanel);
    }, []);

    useEffect(() => {
        if (!noticeVisible) {
            return undefined;
        }
        const timer = window.setTimeout(() => setNoticeDismissed(true), 6000);
        return () => window.clearTimeout(timer);
    }, [noticeVisible]);

    useEffect(() => {
        if (!panelOpen && !bannerVisible) {
            if (previouslyFocused.current && typeof previouslyFocused.current.focus === 'function') {
                previouslyFocused.current.focus();
                previouslyFocused.current = null;
            }
            return undefined;
        }

        previouslyFocused.current = document.activeElement;
        const node = dialogRef.current;
        if (panelOpen) {
            const focusable = node?.querySelector('button, a, input');
            focusable?.focus();
        } else if (bannerVisible && restoreCustomizeFocus.current) {
            customizeButtonRef.current?.focus();
            restoreCustomizeFocus.current = false;
        }

        const getFocusable = () => {
            if (!node) {
                return [];
            }
            return [...node.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
                .filter((element) => !element.hasAttribute('disabled'));
        };

        const onKeyDown = (event) => {
            if (event.key === 'Escape' && panelOpen) {
                event.preventDefault();
                restoreCustomizeFocus.current = true;
                setPanelOpen(false);
                return;
            }

            if (event.key === 'Tab' && panelOpen) {
                const focusable = getFocusable();
                if (focusable.length === 0) {
                    return;
                }
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [panelOpen, bannerVisible]);

    if (!hydrated || !dict) {
        return null;
    }

    const privacyHref = `/${lang}/privacy/`;
    const marketing = gpc ? false : draftMarketing;

    return (
        <>
            {bannerVisible && (
                <div
                    className="cookie-banner"
                    role="dialog"
                    aria-modal="false"
                    aria-labelledby={titleId}
                    ref={(node) => {
                        dialogRef.current = node;
                        bannerRef.current = node;
                    }}
                >
                    <div className="cookie-banner-copy">
                        <p className="cookie-banner-kicker">{dict.kicker}</p>
                        <h2 id={titleId} className="cookie-banner-title">{dict.title}</h2>
                        <p className="cookie-banner-text">
                            {dict.description}{' '}
                            <Link href={privacyHref} className="cookie-banner-link">
                                {dict.privacyLink}
                            </Link>
                        </p>
                    </div>
                    <div className="cookie-banner-actions">
                        <button
                            type="button"
                            className="btn cookie-btn cookie-btn-choice"
                            onClick={() => persistChoice(false)}
                        >
                            {dict.reject}
                        </button>
                        <button
                            type="button"
                            className="btn cookie-btn cookie-btn-choice"
                            onClick={() => persistChoice(true)}
                        >
                            {dict.accept}
                        </button>
                        <button
                            type="button"
                            className="cookie-customize-link"
                            ref={customizeButtonRef}
                            onClick={() => {
                                setDraftMarketing(false);
                                setPanelOpen(true);
                            }}
                        >
                            {dict.customize}
                        </button>
                    </div>
                </div>
            )}

            {panelOpen && (
                <div
                    className="cookie-panel-backdrop"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            restoreCustomizeFocus.current = true;
                            setPanelOpen(false);
                        }
                    }}
                >
                    <div
                        className="cookie-panel"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={panelTitleId}
                        ref={dialogRef}
                    >
                        <div className="cookie-panel-header">
                            <h2 id={panelTitleId}>{dict.panelTitle}</h2>
                            <button
                                type="button"
                                className="cookie-panel-close"
                                aria-label={dict.close}
                                onClick={() => {
                                    restoreCustomizeFocus.current = true;
                                    setPanelOpen(false);
                                }}
                            >
                                ×
                            </button>
                        </div>
                        <p className="cookie-panel-intro">{dict.panelIntro}</p>
                        {gpc && (
                            <p className="cookie-gpc-note">{dict.gpcHonored}</p>
                        )}

                        <div className="cookie-pref">
                            <div>
                                <p className="cookie-pref-title">{dict.necessaryTitle}</p>
                                <p className="cookie-pref-text">{dict.necessaryText}</p>
                            </div>
                            <span className="cookie-pref-always">{dict.alwaysOn}</span>
                        </div>

                        <div className="cookie-pref">
                            <div>
                                <label className="cookie-pref-title" htmlFor={marketingId}>
                                    {dict.marketingTitle}
                                </label>
                                <p className="cookie-pref-text">{dict.marketingText}</p>
                            </div>
                            <button
                                id={marketingId}
                                type="button"
                                className={`cookie-toggle ${marketing ? 'is-on' : ''}`}
                                role="switch"
                                aria-checked={marketing}
                                disabled={gpc}
                                onClick={() => setDraftMarketing((value) => !value)}
                            >
                                <span className="cookie-toggle-thumb" />
                            </button>
                        </div>

                        <div className="cookie-panel-actions">
                            <button
                                type="button"
                                className="btn cookie-btn cookie-btn-secondary"
                                onClick={() => persistChoice(false)}
                            >
                                {dict.reject}
                            </button>
                            <button
                                type="button"
                                className="btn cookie-btn cookie-btn-primary"
                                onClick={() => persistChoice(marketing)}
                            >
                                {dict.save}
                            </button>
                        </div>
                        <p className="cookie-panel-privacy">
                            <Link href={privacyHref} className="cookie-banner-link" onClick={() => {
                                restoreCustomizeFocus.current = false;
                                setPanelOpen(false);
                            }}>
                                {dict.privacyLink}
                            </Link>
                        </p>
                    </div>
                </div>
            )}

            {noticeVisible && gpc && (
                <div className="cookie-gpc-toast" role="status">
                    {dict.gpcHonored}
                </div>
            )}
        </>
    );
}
