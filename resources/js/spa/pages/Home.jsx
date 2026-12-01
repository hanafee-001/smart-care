import { Link } from "react-router-dom";
import {
    Bell,
    BookOpen,
    CheckCircle2,
    ClipboardCheck,
    HeartHandshake,
    ShieldCheck,
    UsersRound,
    LogIn as IconLogIn,
} from "lucide-react";

const ASSET = "/images/home/";

export default function Home() {
    const featureCards = [
        {
            icon: ClipboardCheck,
            image: `${ASSET}feature-attendance.png`,
            title: "เช็คชื่อการเข้าเรียน",
            description:
                "รองรับการเช็คชื่อรายวิชา แยก มา สาย ลากิจ ลาป่วย และขาด",
            iconClass: "text-violet-600 bg-violet-50",
        },
        {
            icon: UsersRound,
            image: `${ASSET}feature-students.png`,
            title: "ดูแลผู้เรียนเป็นระบบ",
            description:
                "เชื่อมโยงข้อมูลผู้เรียน ปวช. / ปวส. กลุ่มเรียน และครูที่ปรึกษา",
            iconClass: "text-emerald-600 bg-emerald-50",
        },
        {
            icon: BookOpen,
            image: `${ASSET}feature-reports.png`,
            title: "รายงานสำหรับผู้บริหาร",
            description: "สรุปภาพรวมการมาเรียนและข้อมูลดูแลช่วยเหลือผู้เรียน",
            iconClass: "text-orange-600 bg-orange-50",
        },
        {
            icon: HeartHandshake,
            image: `${ASSET}feature-care.png`,
            title: "ดูแลช่วยเหลือผู้เรียน",
            description: "ติดตามพฤติกรรม ให้คำปรึกษา และดูแลอย่างเข้าใจ",
            iconClass: "text-rose-600 bg-rose-50",
        },
        {
            icon: Bell,
            image: `${ASSET}feature-notification.png`,
            title: "รองรับการแจ้งเตือน",
            description:
                "เตรียมต่อยอดแจ้งเตือนถึงครู ผู้บริหาร และผู้ปกครองในอนาคต",
            iconClass: "text-blue-600 bg-blue-50",
        },
        {
            icon: ShieldCheck,
            image: `${ASSET}feature-security.png`,
            title: "ปลอดภัยและเชื่อถือได้",
            description: "แยกสิทธิ์การใช้งานตามบทบาทของผู้ใช้งานในระบบ",
            iconClass: "text-purple-600 bg-purple-50",
        },
    ];

    const quickLinks = [
        {
            title: "สำหรับครู",
            description: "เช็คชื่อ ดูแลผู้เรียน",
            icon: ClipboardCheck,
        },
        {
            title: "สำหรับนักเรียน",
            description: "ดูข้อมูลการมาเรียน",
            icon: BookOpen,
        },
        {
            title: "สำหรับผู้ปกครอง",
            description: "ติดตามบุตรหลาน",
            icon: UsersRound,
        },
        {
            title: "สำหรับผู้บริหาร",
            description: "ติดตามภาพรวม",
            icon: ShieldCheck,
        },
        {
            title: "ข่าวสาร/กิจกรรม",
            description: "ประกาศและกิจกรรม",
            icon: Bell,
        },
    ];

    return (
        <main className="min-h-screen overflow-hidden bg-violet-50 pt-28 text-slate-800 md:pt-32">
            <section className="relative min-h-[500px] overflow-hidden">
                <img
                    src={`${ASSET}hero-bg.png`}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-violet-50/80 to-white/65" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.16),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(167,139,250,0.20),transparent_32%)]" />

                {/* <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-6 py-14 lg:grid-cols-12 lg:px-8 lg:py-20"> */}
                <div className="relative mx-auto grid max-w-7xl items-stretch gap-6 px-6 py-14 lg:grid-cols-12 lg:px-8 lg:py-20">
                    {/* LEFT SIDE: TEXT + STUDENTS */}
                    <div className="relative lg:col-span-8">
                        <div className="relative h-full min-h-[520px] overflow-hidden rounded-[2.5rem]">
                            {/* soft background blend */}
                            <div className="absolute inset-0 bg-gradient-to-r from-white/70 via-white/35 to-transparent" />
                            <div className="absolute -bottom-10 left-0 right-0 h-36 rounded-[60%_60%_0_0] bg-violet-300/35 blur-sm" />
                            <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-r from-violet-300/55 via-violet-200/35 to-transparent [clip-path:ellipse(75%_55%_at_25%_100%)]" />

                            {/* text */}
                            <div className="relative z-20 max-w-[520px] px-3 pt-10 lg:pt-14">
                                {/* rounded-full bg-white/75 */}
                                <div className="mb-4 flex items-start gap-4">
                                    <img
                                        src="/app-icons/icon-96x96.png"
                                        alt="YVC Smart Care"
                                        className="mt-1 h-14 w-14 shrink-0 rounded-2xl object-cover shadow-lg shadow-violet-950/20 ring-1 ring-violet-200/70 sm:h-16 sm:w-16"
                                    />

                                    <div className="min-w-0">
                                        <h1 className="text-2xl font-black leading-tight text-slate-950 sm:text-2xl lg:text-2xl">
                                            ระบบดูแลผู้เรียน
                                            <span className="mt-1 block text-violet-700">
                                                อาชีวศึกษา ยะลา
                                            </span>
                                        </h1>
                                    </div>
                                </div>

                                <div className="inline-flex items-center gap-2 text-md font-bold text-violet-700 shadow-sm backdrop-blur text-md md:text-xl">
                                    {/* <ShieldCheck size={30} /> */}
                                    Smart Care for Yala Vocational College
                                </div>

                                {/* <h1 className="text-2xl font-black leading-tight tracking-tight text-slate-900 md:text-3xl">
                                    ระบบดูแลผู้เรียน
                                    <span className="mt-1 block text-violet-700">
                                        อาชีวศึกษา ยะลา
                                    </span>
                                </h1> */}

                                <p className="mt-1 text-lg font-bold text-slate-700 md:text-xl">
                                    ดูแลด้วยใจ ใช้เทคโนโลยีอย่างสร้างสรรค์
                                </p>

                                <p className="mt-4 max-w-md text-base leading-8 text-slate-600">
                                    เชื่อมโยงข้อมูลผู้เรียน ครู ผู้ปกครอง
                                    <br />
                                    และผู้เกี่ยวข้อง เพื่อการติดตาม ดูแล
                                    <br />
                                    และวิเคราะห์ข้อมูลผู้เรียนอย่างเป็นระบบ
                                </p>

                                <div className="mt-8 max-w-md">
                                    <Link
                                        to="/login"
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-8 py-4 text-base font-bold text-white shadow-xl shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700 lg:w-[50%]"
                                    >
                                        <IconLogIn size={20} />
                                        เข้าสู่ระบบ
                                    </Link>
                                </div>
                            </div>

                            {/* students image */}
                            <img
                                src={`${ASSET}hero-students.png`}
                                alt="นักเรียนอาชีวศึกษา"
                                className="pointer-events-none relative z-10 mx-auto -mt-2 w-full max-w-[620px] object-contain drop-shadow-2xl lg:absolute lg:bottom-0 lg:right-[-5px] lg:mt-0 lg:max-w-[660px]"
                            />

                            {/* fade for blending */}
                            {/* <div className="pointer-events-none absolute bottom-0 right-0 z-30 h-28 w-[70%] bg-gradient-to-t from-white/70 to-transparent" /> */}
                        </div>
                    </div>

                    {/* RIGHT SIDE */}
                    <div className="relative z-30 flex lg:col-span-4">
                        <div className="h-full w-full overflow-hidden rounded-[2rem] border border-white/70 bg-white/85 p-4 shadow-2xl shadow-violet-200/70 backdrop-blur">
                            <img
                                src={`${ASSET}attendance-card.png`}
                                alt="ตัวอย่างหน้าจอเช็คชื่อ"
                                className="h-full w-auto rounded-3xl object-cover"
                            />
                        </div>
                    </div>
                </div>

                <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-violet-50 to-transparent" />
            </section>

            {/* <section
                id="features"
                className="relative mx-auto -mt-16 max-w-7xl px-6 pb-8 lg:px-8"
            >
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {featureCards.map((item) => {
                        const Icon = item.icon;

                        return (
                            <article
                                key={item.title}
                                className="group overflow-hidden rounded-3xl border border-white bg-white p-5 shadow-xl shadow-violet-100 transition hover:-translate-y-1 hover:shadow-2xl"
                            >
                                <div className="mb-4 overflow-hidden rounded-2xl bg-slate-100">
                                    <img
                                        src={item.image}
                                        alt={item.title}
                                        className="h-36 w-full object-cover transition duration-500 group-hover:scale-105"
                                    />
                                </div>

                                <div className="flex items-start gap-4">
                                    <div
                                        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${item.iconClass}`}
                                    >
                                        <Icon size={28} />
                                    </div>

                                    <div>
                                        <h3 className="text-lg font-black text-slate-800">
                                            {item.title}
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-slate-600">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section> */}

            <section className="mx-auto max-w-7xl px-6 pb-5 lg:px-8">
                <div className="rounded-3xl border border-white bg-white/90 p-5 shadow-xl shadow-violet-100 backdrop-blur">
                    <div className="grid gap-4 md:grid-cols-5">
                        {quickLinks.map((item) => {
                            const Icon = item.icon;

                            return (
                                <div
                                    key={item.title}
                                    className="flex items-center gap-3 rounded-2xl bg-violet-50/60 p-4"
                                >
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm">
                                        <Icon size={22} />
                                    </div>

                                    <div>
                                        <h4 className="text-sm font-black text-violet-700">
                                            {item.title}
                                        </h4>
                                        <p className="mt-1 text-xs leading-5 text-slate-500">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>
        </main>
    );
}
