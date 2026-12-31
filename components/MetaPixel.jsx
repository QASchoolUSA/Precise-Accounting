'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
    CONSENT_EVENT,
    hasMarketingConsent,
    readConsent,
} from '../lib/consent';

const META_PIXEL_ID = '1323282592990890';

function ensureFbq() {
    if (typeof window === 'undefined' || window.fbq) {
        return;
    }

    /* Meta Pixel base code */
    !(function (f, b, e, v, n, t, s) {
        if (f.fbq) return;
        n = f.fbq = function () {
            n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = !0;
        n.version = '2.0';
        n.queue = [];
        t = b.createElement(e);
        t.async = !0;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
}

function revokePixelConsent() {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
        window.fbq('consent', 'revoke');
    }
}

function grantPixelAndTrack() {
    ensureFbq();
    if (typeof window.fbq !== 'function') {
        return;
    }

    window.fbq('consent', 'revoke');
    if (!window.__paMetaPixelInitialized) {
        window.fbq('init', META_PIXEL_ID);
        window.__paMetaPixelInitialized = true;
    }
    window.fbq('consent', 'grant');
    window.fbq('track', 'PageView');
}

export default function MetaPixel() {
    const pathname = usePathname();
    const lastTrackedPath = useRef(null);

    useEffect(() => {
        const syncPixel = () => {
            if (!hasMarketingConsent(readConsent())) {
                revokePixelConsent();
                lastTrackedPath.current = null;
                return;
            }

            if (lastTrackedPath.current === pathname && window.__paMetaPixelInitialized) {
                window.fbq?.('consent', 'grant');
                return;
            }

            grantPixelAndTrack();
            lastTrackedPath.current = pathname;
        };

        syncPixel();
        window.addEventListener(CONSENT_EVENT, syncPixel);
        return () => window.removeEventListener(CONSENT_EVENT, syncPixel);
    }, [pathname]);

    return null;
}
