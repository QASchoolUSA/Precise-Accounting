export const CONSENT_STORAGE_KEY = 'pa-cookie-consent';
export const CONSENT_VERSION = 1;
export const CONSENT_EVENT = 'pa-consent-change';
export const OPEN_COOKIE_SETTINGS_EVENT = 'pa-open-cookie-settings';

export function isGlobalPrivacyControlEnabled() {
    if (typeof navigator === 'undefined') {
        return false;
    }
    return navigator.globalPrivacyControl === true;
}

export function readConsent() {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
        if (!raw) {
            return null;
        }

        const parsed = JSON.parse(raw);
        if (!parsed || parsed.version !== CONSENT_VERSION) {
            return null;
        }

        return {
            version: CONSENT_VERSION,
            necessary: true,
            marketing: parsed.marketing === true,
            gpcHonored: parsed.gpcHonored === true,
            timestamp: typeof parsed.timestamp === 'string' ? parsed.timestamp : null,
        };
    } catch {
        return null;
    }
}

export function writeConsent({ marketing, gpcHonored = false }) {
    const consent = {
        version: CONSENT_VERSION,
        necessary: true,
        marketing: marketing === true,
        gpcHonored: gpcHonored === true,
        timestamp: new Date().toISOString(),
    };

    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: consent }));
    return consent;
}

export function hasMarketingConsent(consent = readConsent()) {
    if (isGlobalPrivacyControlEnabled()) {
        return false;
    }
    return consent?.marketing === true;
}

export function openCookieSettings() {
    if (typeof window === 'undefined') {
        return;
    }
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}
