import { useCallback, useEffect, useState } from "react";

const ACCESS_URL = "/api/teaching-supervision/evaluator-access";
const CACHE_TTL_MS = 60_000;

const accessCache = new Map();
const pendingRequests = new Map();

const emptyAccess = {
    hasActiveMembership: false,
    membershipCount: 0,
    roles: [],
    canEvaluate: false,
    canTrackTeam: false,
    canApproveResult: false,
};

function normalizeAccess(payload) {
    return {
        hasActiveMembership: payload?.has_active_membership === true,
        membershipCount: Number(payload?.membership_count || 0),
        roles: Array.isArray(payload?.roles) ? payload.roles : [],
        canEvaluate: payload?.can_evaluate === true,
        canTrackTeam: payload?.can_track_team === true,
        canApproveResult: payload?.can_approve_result === true,
    };
}

async function fetchAccess(userId, force = false) {
    if (!userId) {
        return emptyAccess;
    }

    const cacheKey = String(userId);
    const cached = accessCache.get(cacheKey);
    const isFresh =
        cached && Date.now() - cached.cachedAt < CACHE_TTL_MS;

    if (!force && isFresh) {
        return cached.access;
    }

    if (!force && pendingRequests.has(cacheKey)) {
        return pendingRequests.get(cacheKey);
    }

    const request = fetch(ACCESS_URL, {
        method: "GET",
        credentials: "same-origin",
        headers: {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest",
        },
    })
        .then(async (response) => {
            if (!response.ok) {
                const payload = await response.json().catch(() => ({}));
                throw new Error(
                    payload?.message ||
                        "ไม่สามารถตรวจสอบสิทธิ์คณะกรรมการนิเทศได้"
                );
            }

            return response.json();
        })
        .then((payload) => {
            const access = normalizeAccess(payload);

            accessCache.set(cacheKey, {
                access,
                cachedAt: Date.now(),
            });

            return access;
        })
        .finally(() => {
            pendingRequests.delete(cacheKey);
        });

    pendingRequests.set(cacheKey, request);

    return request;
}

export default function useTeachingSupervisionEvaluatorAccess({
    userId,
    enabled = true,
} = {}) {
    const [access, setAccess] = useState(emptyAccess);
    const [loading, setLoading] = useState(Boolean(enabled && userId));
    const [error, setError] = useState(null);

    const load = useCallback(
        async (force = false) => {
            if (!enabled || !userId) {
                setAccess(emptyAccess);
                setLoading(false);
                setError(null);
                return emptyAccess;
            }

            setLoading(true);
            setError(null);

            try {
                const nextAccess = await fetchAccess(userId, force);
                setAccess(nextAccess);
                return nextAccess;
            } catch (requestError) {
                setAccess(emptyAccess);
                setError(requestError);
                return emptyAccess;
            } finally {
                setLoading(false);
            }
        },
        [enabled, userId]
    );

    useEffect(() => {
        let active = true;

        if (!enabled || !userId) {
            setAccess(emptyAccess);
            setLoading(false);
            setError(null);
            return () => {
                active = false;
            };
        }

        setLoading(true);
        setError(null);

        fetchAccess(userId)
            .then((nextAccess) => {
                if (active) {
                    setAccess(nextAccess);
                }
            })
            .catch((requestError) => {
                if (active) {
                    setAccess(emptyAccess);
                    setError(requestError);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [enabled, userId]);

    return {
        ...access,
        loading,
        error,
        refresh: () => load(true),
    };
}
