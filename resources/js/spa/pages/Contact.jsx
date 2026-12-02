import {
    Building2,
    ExternalLink,
    Globe2,
    Mail,
    MapPin,
    Phone,
} from "lucide-react";

const LOGO = "/images/yvc.png";
const SmartCareLogo = "/app-icons/icon-96x96.png";

const contactInfo = {
    collegeNameTh: "วิทยาลัยอาชีวศึกษายะลา",
    collegeNameEn: "Yala Vocational College",
    address:
        "100 หมู่ 5 ถนนสาย 15 ตำบลสะเตงนอก อำเภอเมือง จังหวัดยะลา 95000",
    phone: "073-274803",
    fax: "073-274803",
    website: "https://www.yvc.ac.th",
    contactPage: "https://www.yvc.ac.th/?page_id=120",
    facebook: "https://www.facebook.com/pr.yvc2",
    tiktok: "https://www.tiktok.com/@pr.yvc",
    ai: "https://ai.yvc.ac.th",
    mapEmbed:
        "https://maps.google.com/maps?q=วิทยาลัยอาชีวศึกษายะลา&t=&z=15&ie=UTF8&iwloc=&output=embed",
    mapLink:
        "https://www.google.com/maps/search/?api=1&query=วิทยาลัยอาชีวศึกษายะลา",
};

const channelItems = [
    {
        title: "เว็บไซต์วิทยาลัย",
        description: "ข่าวสาร ประกาศ และข้อมูลหลักของวิทยาลัย",
        href: contactInfo.website,
        image: "/images/yvc.png",
        imageAlt: "เว็บไซต์วิทยาลัย",
    },
    {
        title: "Facebook",
        description: "ติดตามข่าวประชาสัมพันธ์และกิจกรรมของวิทยาลัย",
        href: contactInfo.facebook,
        image: "/images/contacts/icon-facebook.png",
        imageAlt: "Facebook",
    },
    {
        title: "TikTok",
        description: "ช่องทางสื่อสารและคอนเทนต์สั้นของวิทยาลัย",
        href: contactInfo.tiktok,
        image: "/images/contacts/icon-tiktok.png",
        imageAlt: "TikTok",
    },
    {
        title: "น้องไอวี่ YVC AI",
        description: "สอบถามหรือขอคำแนะนำกับ AI อัจฉริยะ",
        href: contactInfo.ai,
        image: "/images/contacts/icon-ivy.png",
        imageAlt: "น้องไอวี่ YVC AI",
    },
];

function ContactCard({ icon: Icon, title, value, description }) {
    return (
        <div className="rounded-3xl border border-white bg-white/90 p-5 shadow-xl shadow-violet-100 backdrop-blur">
            <div className="flex items-start gap-4">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 shadow-sm">
                    <Icon size={26} />
                </div>

                <div className="min-w-0">
                    <h3 className="text-base font-black text-slate-800">
                        {title}
                    </h3>

                    <p className="mt-2 break-words text-sm font-bold leading-7 text-violet-700">
                        {value}
                    </p>

                    {description && (
                        <p className="mt-1 text-sm leading-6 text-slate-500">
                            {description}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

function ChannelImageCard({ href, image, imageAlt, title, description }) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center justify-between gap-4 rounded-3xl border border-white bg-white/90 p-5 shadow-xl shadow-violet-100 transition hover:-translate-y-1 hover:shadow-2xl"
        >
            <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-100">
                    <img
                        src={image}
                        alt={imageAlt}
                        className="h-full w-full object-contain"
                    />
                </div>

                <div className="min-w-0">
                    <h3 className="truncate text-base font-black text-slate-800">
                        {title}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">
                        {description}
                    </p>
                </div>
            </div>

            <ExternalLink
                size={20}
                className="shrink-0 text-slate-300 transition group-hover:text-violet-600"
            />
        </a>
    );
}

export default function Contact({ variant = "public" }) {
    const pagePaddingClass = variant === "auth" ? "py-6" : "pt-28 md:pt-32";

    return (
        <main
            className={`min-h-screen overflow-hidden bg-violet-50 text-slate-800 ${pagePaddingClass}`}
        >
            <section className="relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.20),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(167,139,250,0.22),transparent_35%)]" />

                <div className="relative mx-auto max-w-7xl px-6 py-10 lg:px-8 lg:py-14">
                    <div className="grid items-center gap-8 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-bold text-violet-700 shadow-sm ring-1 ring-violet-100 backdrop-blur">
                                <Mail size={18} />
                                Contact Smart Care
                            </div>

                            <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight text-slate-900 md:text-3xl">
                                ติดต่อเรา
                                <span className="mt-2 block text-violet-700">
                                    {contactInfo.collegeNameTh}
                                </span>
                            </h1>

                            <p className="mt-4 max-w-2xl text-base leading-8 text-slate-600 md:text-lg">
                                ช่องทางติดต่อวิทยาลัย เว็บไซต์หลัก และสื่อสังคมออนไลน์
                                สำหรับติดตามข่าวสาร ประกาศ และการใช้งานระบบ Smart Care
                            </p>

                            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                                <a
                                    href={`tel:${contactInfo.phone}`}
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-violet-200 transition hover:-translate-y-0.5 hover:bg-violet-700"
                                >
                                    <Phone size={19} />
                                    โทร {contactInfo.phone}
                                </a>

                                <a
                                    href={contactInfo.mapLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-white px-6 py-3 text-sm font-bold text-violet-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-violet-50"
                                >
                                    <MapPin size={19} />
                                    เปิดแผนที่
                                </a>
                            </div>
                        </div>

                        <div className="lg:col-span-5">
                            <div className="rounded-[2rem] border border-white bg-white/85 p-6 text-center shadow-2xl shadow-violet-200 backdrop-blur">
                                <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden bg-white shadow-md ring-1 ring-violet-100">
                                    <img
                                        src={SmartCareLogo}
                                        alt="YVC Smart Care"
                                        className="h-full w-full object-contain"
                                        onError={(e) => {
                                            e.currentTarget.style.display =
                                                "none";
                                        }}
                                    />
                                </div>

                                <h2 className="mt-5 text-2xl font-black text-violet-700">
                                    Smart Care
                                </h2>

                                <p className="mt-1 text-sm font-bold text-slate-500">
                                    {contactInfo.collegeNameEn}
                                </p>

                                <div className="mt-5 rounded-2xl bg-violet-50 px-4 py-3 text-sm font-semibold leading-7 text-slate-600">
                                    ระบบดูแลผู้เรียนอาชีวศึกษา
                                    <br />
                                    ดูแลด้วยใจ ใช้เทคโนโลยีอย่างสร้างสรรค์
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-6 pb-8 lg:px-8">
                <div className="grid gap-5 md:grid-cols-3">
                    <ContactCard
                        icon={MapPin}
                        title="สถานที่ติดต่อ"
                        value={contactInfo.collegeNameTh}
                        description={contactInfo.address}
                    />

                    <ContactCard
                        icon={Phone}
                        title="โทรศัพท์"
                        value={contactInfo.phone}
                        description="ติดต่อสำนักงานวิทยาลัย"
                    />

                    <ContactCard
                        icon={Building2}
                        title="แฟกซ์"
                        value={contactInfo.fax}
                        description="หมายเลขแฟกซ์ของวิทยาลัย"
                    />
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-6 pb-12 lg:px-8">
                <div className="mb-5">
                    <h2 className="text-2xl font-black text-slate-900">
                        ช่องทางออนไลน์
                    </h2>
                    <p className="mt-2 text-sm leading-7 text-slate-500">
                        ติดตามข่าวสาร ประกาศ และสอบถามข้อมูลผ่านช่องทางออนไลน์ของวิทยาลัย
                    </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {channelItems.map((item) => (
                        <ChannelImageCard
                            key={item.title}
                            href={item.href}
                            image={item.image}
                            imageAlt={item.imageAlt}
                            title={item.title}
                            description={item.description}
                        />
                    ))}
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-6 pb-16 lg:px-8">
                <div className="overflow-hidden rounded-[2rem] border border-white bg-white/90 shadow-xl shadow-violet-100">
                    <div className="border-b border-slate-100 px-6 py-5">
                        <h2 className="text-2xl font-black text-slate-900">
                            แผนที่วิทยาลัย
                        </h2>
                        <p className="mt-2 text-sm leading-7 text-slate-500">
                            ตำแหน่งของวิทยาลัยอาชีวศึกษายะลา บน Google Maps
                        </p>
                    </div>

                    <div className="grid gap-0 lg:grid-cols-12">
                        <div className="bg-gradient-to-br from-violet-600 to-indigo-600 p-6 text-white lg:col-span-4 lg:p-8">
                            <h3 className="text-xl font-black">
                                {contactInfo.collegeNameTh}
                            </h3>

                            <p className="mt-4 text-sm font-semibold leading-7 text-white/80">
                                {contactInfo.address}
                            </p>

                            <div className="mt-6 space-y-2 text-sm font-semibold text-white/80">
                                <p>โทรศัพท์: {contactInfo.phone}</p>
                                <p>แฟกซ์: {contactInfo.fax}</p>
                            </div>

                            <a
                                href={contactInfo.mapLink}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-6 inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-violet-700 shadow-lg transition hover:bg-violet-50"
                            >
                                <ExternalLink size={18} />
                                เปิดใน Google Maps
                            </a>
                        </div>

                        <div className="lg:col-span-8">
                            <iframe
                                title="Yala Vocational College Map"
                                src={contactInfo.mapEmbed}
                                width="100%"
                                height="420"
                                style={{ border: 0 }}
                                allowFullScreen=""
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                className="h-[320px] w-full lg:h-[420px]"
                            />
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}