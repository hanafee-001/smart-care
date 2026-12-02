import { useEffect, useRef, useState } from "react";
import {
    Bot,
    Send,
    RotateCcw,
    Sparkles,
    ShieldCheck,
    BookOpenText,
    Loader2,
    UserCheck,
    AlertCircle,
    ChevronRight,
} from "lucide-react";

const MODES = {
    llm_summary: "วิเคราะห์ด้วย AI",
    llm_chat: "สนทนาด้วย AI",
    local_retrieval: "ข้อมูลจากระบบ",
    local_fallback: "ข้อมูลสำรองจากระบบ",
    no_match: "ไม่พบข้อมูล",
    private_handoff: "ข้อมูลจำกัดสิทธิ์",
};

const TEACHER_PROMPTS = [
    "สวัสดีครับ ช่วยอะไรได้บ้าง",
    "นักเรียนของผมมีใครมีความเสี่ยงบ้าง",
    "ตารางสอนสัปดาห์นี้มีวิชาอะไรบ้าง",
    "สรุปการเข้าแถวตอนเช้าของกลุ่มที่ปรึกษา",
    "สรุปผลการนิเทศการสอนและงานที่ต้องประเมิน",
    "อาจารย์แผนกคอมมีใครบ้าง",
    "ผู้บริหารวิทยาลัยมีใครบ้าง",
];

const GENERAL_PROMPTS = [
    "สวัสดีครับ ช่วยอะไรได้บ้าง",
    "วิทยาลัยมีแผนกอะไรบ้าง",
    "มีสาขาวิชาทั้งหมดกี่สาขา",
    "สมัครเรียนต้องทำอย่างไร",
];

export default function AiAssistantIndex() {
    const [status, setStatus] = useState(null);
    const [messages, setMessages] = useState([
        {
            role: "assistant",
            text: "สวัสดีครับ ผมคือผู้ช่วยอัจฉริยะ Smart Care สำหรับบุคลากรและผู้ใช้งานที่เข้าสู่ระบบแล้ว สามารถสอบถามข้อมูลนักเรียนกลุ่มเสี่ยง ตารางสอน การเข้าแถว นิเทศการสอน หรือข้อมูลวิทยาลัยได้เลยครับ",
            mode: null,
            provider: null,
            model: null,
            sources: [],
        },
    ]);
    const [question, setQuestion] = useState("");
    const [context, setContext] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const endRef = useRef(null);

    useEffect(() => {
        window.axios
            .get("/api/robot/assistant/status")
            .then(({ data }) => setStatus(data))
            .catch(() => {});
    }, []);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, busy]);

    const prompts =
        status?.scope_type === "teacher" || status?.scope_type === "admin"
            ? TEACHER_PROMPTS
            : GENERAL_PROMPTS;

    async function sendQuestion(textToSend) {
        const q = (textToSend ?? question).trim();
        if (!q || busy) return;

        setBusy(true);
        setError("");
        setQuestion("");
        setMessages((prev) => [...prev, { role: "user", text: q }]);

        try {
            const { data } = await window.axios.post("/api/robot/assistant/ask", {
                question: q,
                context,
            });
            setContext(data.context ?? null);
            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    text: data.answer || "ไม่พบคำตอบ",
                    mode: data.mode || null,
                    provider: data.summary_provider || data.planner_provider || null,
                    model: data.summary_model || data.planner_model || null,
                    sources: data.sources || [],
                },
            ]);
        } catch (err) {
            const msg =
                err.response?.status === 429
                    ? "ส่งคำถามถี่เกินไป กรุณารอสักครู่แล้วลองใหม่"
                    : "ไม่สามารถเชื่อมต่อผู้ช่วย AI ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง";
            setError(msg);
        } finally {
            setBusy(false);
        }
    }

    function handleReset() {
        setContext(null);
        setError("");
        setQuestion("");
        setMessages([
            {
                role: "assistant",
                text: "เริ่มการสนทนาใหม่แล้วครับ พิมพ์คำถามที่ต้องการสอบถามได้เลย",
                mode: null,
                provider: null,
                model: null,
                sources: [],
            },
        ]);
    }

    return (
        <div className="mx-auto max-w-5xl space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
                        <Bot className="h-7 w-7" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            ผู้ช่วยอัจฉริยะ Smart Care
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            {status?.teacher
                                ? `โหมดอาจารย์: ${status.teacher.name}${
                                      status.teacher.department
                                          ? ` · แผนก${status.teacher.department}`
                                          : ""
                                  }`
                                : status?.scope_type === "admin"
                                ? "โหมดผู้ดูแลระบบ · เข้าถึงข้อมูลภาพรวมและข้อมูลอาจารย์ในระบบ"
                                : "โหมดผู้ใช้งานที่เข้าสู่ระบบแล้ว"}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-violet-800">
                        {status?.teacher ? (
                            <UserCheck className="h-4 w-4" />
                        ) : (
                            <ShieldCheck className="h-4 w-4" />
                        )}
                        {status?.teacher
                            ? "สิทธิ์ข้อมูลอาจารย์ส่วนตัว"
                            : status?.scope_type === "admin"
                            ? "สิทธิ์ผู้ดูแลระบบ"
                            : "ข้อมูลทั่วไป"}
                    </span>
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RotateCcw className="h-4 w-4" />
                        เริ่มใหม่
                    </button>
                </div>
            </section>

            <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="max-h-[55vh] min-h-[340px] space-y-4 overflow-y-auto p-5">
                    {messages.map((m, idx) => (
                        <div
                            key={idx}
                            className={`flex ${
                                m.role === "user" ? "justify-end" : "justify-start"
                            }`}
                        >
                            <div
                                className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                                    m.role === "user"
                                        ? "bg-violet-600 text-white"
                                        : "border border-slate-200 bg-slate-50 text-slate-900"
                                }`}
                            >
                                {m.role === "assistant" && (m.mode || m.provider) && (
                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                                        {m.mode && (
                                            <span className="inline-flex items-center gap-1 rounded-md bg-violet-100 px-2 py-0.5 text-violet-800">
                                                <Sparkles className="h-3 w-3" />
                                                {MODES[m.mode] || m.mode}
                                            </span>
                                        )}
                                        {m.provider && (
                                            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-slate-700">
                                                {m.provider}
                                                {m.model ? ` · ${m.model}` : ""}
                                            </span>
                                        )}
                                    </div>
                                )}
                                <p className="whitespace-pre-wrap break-words">
                                    {m.text}
                                </p>
                                {m.sources && m.sources.length > 0 && (
                                    <div className="border-t border-slate-200 pt-2 text-xs text-slate-600">
                                        <p className="mb-1 flex items-center gap-1 font-semibold text-slate-700">
                                            <BookOpenText className="h-3.5 w-3.5 text-violet-600" />
                                            แหล่งข้อมูลอ้างอิง ({m.sources.length})
                                        </p>
                                        <ul className="space-y-0.5 pl-4 list-disc">
                                            {m.sources.map((s, si) => (
                                                <li key={si}>
                                                    {s.title}{" "}
                                                    <span className="text-slate-400">
                                                        ({s.source})
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    {busy && (
                        <div className="flex justify-start">
                            <div className="inline-flex items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-700">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                กำลังวิเคราะห์ข้อมูลและเรียบเรียงคำตอบ...
                            </div>
                        </div>
                    )}
                    <div ref={endRef} />
                </div>

                <div className="border-t border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    {error && (
                        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            {error}
                        </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                        {prompts.map((p) => (
                            <button
                                key={p}
                                type="button"
                                disabled={busy}
                                onClick={() => sendQuestion(p)}
                                className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs font-medium text-violet-700 hover:bg-violet-50 disabled:opacity-50"
                            >
                                {p}
                                <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                        ))}
                    </div>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            sendQuestion();
                        }}
                        className="flex gap-2"
                    >
                        <input
                            type="text"
                            maxLength={500}
                            disabled={busy}
                            value={question}
                            onChange={(e) => setQuestion(e.target.value)}
                            placeholder="พิมพ์คำถาม เช่น นักเรียนของผมมีใครเสี่ยงบ้าง..."
                            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100 disabled:opacity-60"
                        />
                        <button
                            type="submit"
                            disabled={busy || !question.trim()}
                            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                        >
                            {busy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Send className="h-4 w-4" />
                            )}
                            ส่ง
                        </button>
                    </form>
                </div>
            </section>
        </div>
    );
}
