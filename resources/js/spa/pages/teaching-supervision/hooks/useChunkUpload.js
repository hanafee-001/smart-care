import { useCallback, useRef, useState } from "react";

const DEFAULT_RETRIES = 3;

export default function useChunkUpload({
    baseUrl = "/api/teaching-supervision/uploads",
    retries = DEFAULT_RETRIES,
    onCompleted,
} = {}) {
    const [state, setState] = useState({
        status: "idle",
        progress: 0,
        uploadedChunks: 0,
        totalChunks: 0,
        session: null,
        error: null,
    });

    const fileRef = useRef(null);
    const sessionRef = useRef(null);
    const pausedRef = useRef(false);
    const abortRef = useRef(null);

    const getCookie = useCallback((name) => {
        const prefix = `${name}=`;
        const cookie = document.cookie
            .split("; ")
            .find((item) => item.startsWith(prefix));

        if (!cookie) return null;

        return decodeURIComponent(cookie.slice(prefix.length));
    }, []);

    const ensureCsrfCookie = useCallback(async () => {
        const response = await fetch("/sanctum/csrf-cookie", {
            method: "GET",
            credentials: "same-origin",
            headers: {
                Accept: "application/json",
                "X-Requested-With": "XMLHttpRequest",
            },
        });

        if (!response.ok) {
            throw new Error("ไม่สามารถเตรียม CSRF token สำหรับการอัปโหลดได้");
        }
    }, []);

    const requestJson = useCallback(
        async (url, options = {}) => {
            const method = String(options.method || "GET").toUpperCase();
            const requiresCsrf = !["GET", "HEAD", "OPTIONS"].includes(method);

            if (requiresCsrf && !getCookie("XSRF-TOKEN")) {
                await ensureCsrfCookie();
            }

            const xsrfToken = requiresCsrf
                ? getCookie("XSRF-TOKEN")
                : null;

            const headers = {
                Accept: "application/json",
                "X-Requested-With": "XMLHttpRequest",
                ...(options.body instanceof FormData
                    ? {}
                    : { "Content-Type": "application/json" }),
                ...(xsrfToken
                    ? { "X-XSRF-TOKEN": xsrfToken }
                    : {}),
                ...(options.headers || {}),
            };

            const response = await fetch(url, {
                ...options,
                credentials: "same-origin",
                headers,
            });

            const payload = await response.json().catch(() => ({}));

            if (!response.ok) {
                const firstValidationError = payload?.errors
                    ? Object.values(payload.errors).flat()[0]
                    : null;

                throw new Error(
                    firstValidationError ||
                        payload?.message ||
                        "เกิดข้อผิดพลาดระหว่างอัปโหลดไฟล์"
                );
            }

            return payload;
        },
        [ensureCsrfCookie, getCookie]
    );

    const withRetry = useCallback(
        async (callback) => {
            let lastError;

            for (let attempt = 1; attempt <= retries; attempt += 1) {
                try {
                    return await callback();
                } catch (error) {
                    lastError = error;
                    if (error?.name === "AbortError") throw error;
                    if (attempt < retries) {
                        await new Promise((resolve) =>
                            setTimeout(resolve, attempt * 750)
                        );
                    }
                }
            }

            throw lastError;
        },
        [retries]
    );

    const runUpload = useCallback(
        async (file, session) => {
            fileRef.current = file;
            sessionRef.current = session;
            pausedRef.current = false;

            const uploadedIndexes = new Set(
                session.uploaded_chunk_indexes || []
            );

            setState((current) => ({
                ...current,
                status: "uploading",
                session,
                error: null,
                uploadedChunks: uploadedIndexes.size,
                totalChunks: session.total_chunks,
                progress:
                    session.total_chunks > 0
                        ? (uploadedIndexes.size / session.total_chunks) * 100
                        : 0,
            }));

            try {
                for (
                    let index = 0;
                    index < session.total_chunks;
                    index += 1
                ) {
                    if (pausedRef.current) return;
                    if (uploadedIndexes.has(index)) continue;

                    const start = index * session.chunk_size;
                    const end = Math.min(start + session.chunk_size, file.size);
                    const blob = file.slice(start, end);
                    const formData = new FormData();
                    formData.append("chunk", blob, `chunk-${index}.part`);

                    abortRef.current = new AbortController();

                    const result = await withRetry(() =>
                        requestJson(
                            `${baseUrl}/${session.uuid}/chunks/${index}`,
                            {
                                method: "POST",
                                body: formData,
                                signal: abortRef.current.signal,
                            }
                        )
                    );

                    const upload = result.upload;
                    sessionRef.current = upload;
                    uploadedIndexes.add(index);

                    setState((current) => ({
                        ...current,
                        session: upload,
                        uploadedChunks: upload.uploaded_chunks,
                        totalChunks: upload.total_chunks,
                        progress: upload.progress,
                    }));
                }

                if (pausedRef.current) return;

                setState((current) => ({
                    ...current,
                    status: "completing",
                }));

                const completed = await requestJson(
                    `${baseUrl}/${session.uuid}/complete`,
                    { method: "POST", body: JSON.stringify({}) }
                );

                sessionRef.current = completed.upload;
                setState({
                    status: "completed",
                    progress: 100,
                    uploadedChunks: completed.upload.total_chunks,
                    totalChunks: completed.upload.total_chunks,
                    session: completed.upload,
                    error: null,
                });

                onCompleted?.(completed.upload);
            } catch (error) {
                if (error?.name === "AbortError" && pausedRef.current) {
                    setState((current) => ({
                        ...current,
                        status: "paused",
                    }));
                    return;
                }

                setState((current) => ({
                    ...current,
                    status: "error",
                    error: error?.message || "อัปโหลดไฟล์ไม่สำเร็จ",
                }));
            } finally {
                abortRef.current = null;
            }
        },
        [baseUrl, onCompleted, requestJson, withRetry]
    );

    const start = useCallback(
        async (file, { assignmentId, uploadType }) => {
            if (!file) throw new Error("กรุณาเลือกไฟล์");

            setState((current) => ({
                ...current,
                status: "initializing",
                error: null,
                progress: 0,
            }));

            try {
                const result = await requestJson(baseUrl, {
                    method: "POST",
                    body: JSON.stringify({
                        assignment_id: assignmentId,
                        upload_type: uploadType,
                        original_name: file.name,
                        mime_type: file.type || null,
                        total_size: file.size,
                    }),
                });

                await runUpload(file, result.upload);
            } catch (error) {
                setState((current) => ({
                    ...current,
                    status: "error",
                    error: error?.message || "ไม่สามารถเริ่มอัปโหลดได้",
                }));
            }
        },
        [baseUrl, requestJson, runUpload]
    );

    const resume = useCallback(async () => {
        if (!fileRef.current || !sessionRef.current) return;

        try {
            const result = await requestJson(
                `${baseUrl}/${sessionRef.current.uuid}`
            );
            await runUpload(fileRef.current, result.upload);
        } catch (error) {
            setState((current) => ({
                ...current,
                status: "error",
                error: error?.message || "ไม่สามารถอัปโหลดต่อได้",
            }));
        }
    }, [baseUrl, requestJson, runUpload]);

    const pause = useCallback(() => {
        pausedRef.current = true;
        abortRef.current?.abort();
        setState((current) => ({ ...current, status: "paused" }));
    }, []);

    const cancel = useCallback(async () => {
        pausedRef.current = true;
        abortRef.current?.abort();

        const session = sessionRef.current;

        if (session?.uuid) {
            try {
                await requestJson(`${baseUrl}/${session.uuid}`, {
                    method: "DELETE",
                });
            } catch {
                // UI ยังต้องกลับสู่สถานะยกเลิก แม้คำขอลบฝั่ง Server ล้มเหลว
            }
        }

        fileRef.current = null;
        sessionRef.current = null;
        setState({
            status: "cancelled",
            progress: 0,
            uploadedChunks: 0,
            totalChunks: 0,
            session: null,
            error: null,
        });
    }, [baseUrl, requestJson]);

    const reset = useCallback(() => {
        fileRef.current = null;
        sessionRef.current = null;
        pausedRef.current = false;
        setState({
            status: "idle",
            progress: 0,
            uploadedChunks: 0,
            totalChunks: 0,
            session: null,
            error: null,
        });
    }, []);

    return {
        ...state,
        start,
        pause,
        resume,
        cancel,
        reset,
    };
}
