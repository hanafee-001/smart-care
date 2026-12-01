import { useEffect, useMemo, useRef, useState } from "react";
import {
    clearDeferredPrompt,
    subscribeDeferredPrompt,
} from "../pwaInstallStore";

function isStandaloneMode() {
    return (
        window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true
    );
}

function detectDevice() {
    const userAgent = window.navigator.userAgent.toLowerCase();

    const isIOS =
        /iphone|ipad|ipod/.test(userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    const isAndroid = /android/.test(userAgent);
    const isWindows = /windows/.test(userAgent);
    const isChrome =
        /chrome|chromium|crios/.test(userAgent) && !/edg/.test(userAgent);
    const isEdge = /edg/.test(userAgent);

    return {
        isIOS,
        isAndroid,
        isWindows,
        isChrome,
        isEdge,
        isStandalone: isStandaloneMode(),
    };
}

async function checkInstalledRelatedPwa() {
    if (!("getInstalledRelatedApps" in navigator)) {
        return false;
    }

    try {
        const relatedApps = await navigator.getInstalledRelatedApps();

        return relatedApps.some((app) => app.platform === "webapp");
    } catch (error) {
        console.warn("Cannot check installed related PWA:", error);
        return false;
    }
}

export default function usePwaInstallPrompt() {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isInstalled, setIsInstalled] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);
    const [isClosedThisSession, setIsClosedThisSession] = useState(false);
    const [promptStatus, setPromptStatus] = useState("checking");

    const fallbackTimerRef = useRef(null);

    const device = useMemo(() => {
        if (typeof window === "undefined") {
            return {
                isIOS: false,
                isAndroid: false,
                isWindows: false,
                isChrome: false,
                isEdge: false,
                isStandalone: false,
            };
        }

        return detectDevice();
    }, []);

    useEffect(() => {
        let cancelled = false;

        const params = new URLSearchParams(window.location.search);

        if (params.get("pwa_reset") === "1") {
            localStorage.removeItem("smartcare_pwa_banner_dismissed_until");
            localStorage.removeItem("smartcare_pwa_installed");

            params.delete("pwa_reset");

            const cleanQuery = params.toString();
            const cleanUrl =
                window.location.pathname +
                (cleanQuery ? `?${cleanQuery}` : "") +
                window.location.hash;

            window.history.replaceState({}, "", cleanUrl);
        }

        if (isStandaloneMode()) {
            setIsInstalled(true);
            setPromptStatus("installed");
            return;
        }

        if (isStandaloneMode()) {
            setIsInstalled(true);
            setPromptStatus("installed");
            return;
        }

        const unsubscribeDeferredPrompt = subscribeDeferredPrompt((event) => {
            if (!event || cancelled) {
                return;
            }

            setDeferredPrompt(event);
            setPromptStatus("available");
        });

        const handleAppInstalled = () => {
            console.log("Smart Care PWA app installed");

            setIsInstalled(true);
            setDeferredPrompt(null);
            setPromptStatus("installed");

            clearDeferredPrompt();

            localStorage.removeItem("smartcare_pwa_banner_dismissed_until");
        };

        window.addEventListener("appinstalled", handleAppInstalled);

        async function initializeBannerState() {
            const installedRelatedPwa = await checkInstalledRelatedPwa();

            if (cancelled) {
                return;
            }

            if (installedRelatedPwa) {
                setIsInstalled(true);
                setPromptStatus("installed");
                return;
            }

            const dismissedUntil = localStorage.getItem(
                "smartcare_pwa_banner_dismissed_until"
            );

            if (dismissedUntil && Number(dismissedUntil) > Date.now()) {
                setIsDismissed(true);
            } else {
                localStorage.removeItem("smartcare_pwa_banner_dismissed_until");
                setIsDismissed(false);
            }

            fallbackTimerRef.current = window.setTimeout(() => {
                setPromptStatus((current) => {
                    if (current === "available" || current === "installed") {
                        return current;
                    }

                    return "manual";
                });
            }, 1500);
        }

        initializeBannerState();

        return () => {
            cancelled = true;

            unsubscribeDeferredPrompt();

            window.removeEventListener("appinstalled", handleAppInstalled);

            if (fallbackTimerRef.current) {
                window.clearTimeout(fallbackTimerRef.current);
            }
        };
    }, []);

    async function installApp() {
        if (!deferredPrompt) {
            return;
        }

        deferredPrompt.prompt();

        const choiceResult = await deferredPrompt.userChoice;

        if (choiceResult.outcome === "accepted") {
            setIsInstalled(true);
            setPromptStatus("installed");
            localStorage.removeItem("smartcare_pwa_banner_dismissed_until");
        } else {
            setPromptStatus("manual");
        }

        setDeferredPrompt(null);
        clearDeferredPrompt();
    }

    function dismissBanner(days = 1) {
        const dismissedUntil = Date.now() + days * 24 * 60 * 60 * 1000;

        setIsDismissed(true);

        localStorage.setItem(
            "smartcare_pwa_banner_dismissed_until",
            String(dismissedUntil)
        );
    }

    function closeThisSession() {
        setIsClosedThisSession(true);
    }

    function resetDismissed() {
        setIsDismissed(false);
        setIsClosedThisSession(false);
        localStorage.removeItem("smartcare_pwa_banner_dismissed_until");
    }

    // const shouldShowIOSGuide = device.isIOS && !device.isStandalone;

    // const shouldShowManualGuide =
    //     !device.isIOS &&
    //     !deferredPrompt &&
    //     promptStatus === "manual" &&
    //     (device.isChrome ||
    //         device.isEdge ||
    //         device.isWindows ||
    //         device.isAndroid);

    // const canShowBanner =
    //     !isInstalled &&
    //     !isDismissed &&
    //     !isClosedThisSession &&
    //     (deferredPrompt || shouldShowIOSGuide || shouldShowManualGuide);

    const shouldShowIOSGuide = device.isIOS && !device.isStandalone;

    // ปิด manual fallback เฉพาะ Desktop
    // Android ยังให้ fallback ได้ เผื่อบางเครื่อง prompt มาช้าหรือ browser ยังไม่ส่งทันที
    const shouldShowManualGuide =
        !device.isIOS &&
        device.isAndroid &&
        !deferredPrompt &&
        promptStatus === "manual";

    const canShowBanner =
        !isInstalled &&
        !isDismissed &&
        !isClosedThisSession &&
        (deferredPrompt || shouldShowIOSGuide || shouldShowManualGuide);

    return {
        deferredPrompt,
        canShowBanner,
        isInstalled,
        isDismissed,
        isClosedThisSession,
        promptStatus,
        device,
        installApp,
        dismissBanner,
        closeThisSession,
        resetDismissed,
    };
}