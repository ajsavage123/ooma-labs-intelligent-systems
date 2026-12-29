import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useNavigate } from "react-router-dom";
import { ArrowUp, Mail, Phone, MessageSquare } from "lucide-react";

interface Section {
  id: string;
  num: string;
  title: string;
  content: string;
}

const sections: Section[] = [
  {
    id: "acceptance",
    num: "01",
    title: "Acceptance of Terms",
    content: `By accessing and using the OOMA Labs website (www.oomalabs.com), Client Portal, and services, you agree to be bound by these Terms of Service.

If you do not agree to these terms, please do not use our website or services. We may update these terms from time to time; continued use of the site after updates constitutes acceptance of the revised terms.`,
  },
  {
    id: "services",
    num: "02",
    title: "Services & Deliverables",
    content: `OOMA Labs provides software engineering and technology services, including:

• Website and web application development
• Mobile application development (Android and iOS)
• Custom software, CRM, ERP, and admin dashboards
• UI/UX design and prototyping
• AI, automation, and API integration services
• Cloud deployment, maintenance, and ongoing support

Deliverables, timelines, and exact scope are defined in individual project proposals or Statements of Work (SOW). Where a project-specific agreement conflicts with these general terms, the project agreement takes precedence.`,
  },
  {
    id: "intellectual-property",
    num: "03",
    title: "Intellectual Property",
    content: `• **OOMA Labs Property:** The OOMA Labs website, brand assets, proprietary tools, and internal workflows remain the property of OOMA Labs.
• **Client Deliverables:** Unless otherwise agreed in writing, upon receipt of full payment, clients receive ownership of the custom code, designs, and deliverables built specifically for their project.
• **Third-Party Software:** Projects may incorporate open-source libraries or third-party services, which remain subject to their respective licenses.
• **Portfolio Use:** We may showcase completed work in our portfolio unless prohibited by a signed non-disclosure agreement (NDA).`,
  },
  {
    id: "payment",
    num: "04",
    title: "Payment Terms",
    content: `• Pricing is provided via custom project proposals and quotations.
• Payments follow the milestone schedule outlined in your project agreement and are billed in Indian Rupees (INR) unless agreed otherwise.
• Applicable taxes (including 18% GST where applicable) are itemized on tax invoices.
• Delayed milestone payments may pause active development until cleared.
• Refunds, where applicable, follow the cancellation terms in your project agreement.`,
  },
  {
    id: "liability",
    num: "05",
    title: "Limitation of Liability",
    content: `To the fullest extent permitted by law:

• OOMA Labs is not liable for indirect, incidental, special, consequential, or punitive damages arising from the use of our website or services.
• Our total aggregate liability for any claim will not exceed the total fees paid by you for the specific service giving rise to the claim.
• We are not responsible for outages, policy changes, or defects in third-party APIs, hosting providers, or payment networks.
• While we engineer for reliability and resolve reported defects under our support terms, we do not warrant completely uninterrupted or error-free operation.`,
  },
  {
    id: "modifications",
    num: "06",
    title: "Project Modifications & Cancellation",
    content: `• **Scope Changes:** Changes to agreed scope may affect delivery timelines and cost, and must be confirmed in writing.
• **Client Cancellation:** If a client cancels an engagement, payment is due for all completed work and work in progress up to the cancellation date.
• **Right to Decline:** We reserve the right to decline or discontinue a project in the event of a breach of these terms, non-payment, or unlawful requests.`,
  },
  {
    id: "rewards",
    num: "07",
    title: "Referral & Reward Program",
    content: `• Registered Client Portal users receive a unique referral code and invite link.
• A referral counts as **Verified** only after the referred new client's requirements are approved, an agreement/SOW is signed, and their initial project advance payment is received and verified by our billing team.
• After **5 verified referrals**, the referrer unlocks a ₹5,000 milestone credit (or 20% discount, as shown on their active reward card) redeemable against eligible upcoming milestone invoices.
• Discounts apply to the pre-GST base fee; GST is calculated on the net payable amount. Rewards are non-transferable and cannot be redeemed for cash.
• Self-referrals, duplicate accounts, and cancelled/refunded advances are disqualified.`,
  },
  {
    id: "contact",
    num: "08",
    title: "Contact & Governing Law",
    content: `For questions or disputes regarding these Terms of Service, please contact us:

• **Email:** hello@oomalabs.com
• **Phone:** +91 93811 67058
• **WhatsApp:** +91 94928 27058
• **Location:** Gachibowli, Hyderabad, Telangana, India

These terms are governed by the laws of India. Any unresolved disputes shall be subject to the exclusive jurisdiction of the courts in Hyderabad, Telangana.`,
  },
];

const TermsOfService = () => {
  const navigate = useNavigate();
  const [activeId, setActiveId] = useState(sections[0].id);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        });
      },
      { rootMargin: "-20% 0px -60% 0px" }
    );

    sections.forEach((section) => {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const parseMarkdown = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={index} className="font-semibold text-emerald-400">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  const renderContent = (content: string) =>
    content.split("\n").map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} className="h-3" />;

      if (trimmed.startsWith("•")) {
        const text = trimmed.substring(1).trim();
        return (
          <div key={idx} className="flex gap-3 pl-1 items-start mt-1.5">
            <span className="text-emerald-500 mt-0.5 select-none">•</span>
            <span className="flex-1 text-[15px] text-zinc-300 leading-7">
              {parseMarkdown(text)}
            </span>
          </div>
        );
      }

      return (
        <p key={idx} className="text-[15px] text-zinc-300 leading-7">
          {parseMarkdown(trimmed)}
        </p>
      );
    });

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100">
      <Navbar onOpenPartner={() => navigate("/partnership")} />

      <main id="main-content" tabIndex={-1} className="pt-28 md:pt-36 pb-20 md:pb-28">
        <div className="max-w-5xl mx-auto px-6 md:px-10">
          {/* Clean Editorial Header */}
          <header className="max-w-3xl pb-10 mb-12 border-b border-zinc-800">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400 mb-3">
              Legal
            </p>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-white mb-4">
              Terms of <span className="text-emerald-400">Service</span>
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed mb-4">
              These terms outline how OOMA Labs provides services, handles project payments and intellectual property, and governs our referral reward program.
            </p>
            <p className="text-xs text-zinc-500">
              Last updated: <span className="text-amber-400 font-medium">December 29, 2026</span> &middot; OOMA Labs Intelligent Systems, Hyderabad
            </p>
          </header>

          {/* Traditional 2-Column Document Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            {/* Table of Contents */}
            <aside className="lg:col-span-3 hidden lg:block">
              <div className="sticky top-28">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-4">
                  Contents
                </p>
                <nav className="flex flex-col border-l border-zinc-800">
                  {sections.map((section) => {
                    const isActive = activeId === section.id;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        className={`-ml-px pl-4 py-1.5 text-left text-xs leading-snug border-l-2 transition-colors ${
                          isActive
                            ? "border-emerald-400 text-emerald-300 font-semibold"
                            : "border-transparent text-zinc-400 hover:text-white"
                        }`}
                      >
                        <span className={`font-mono text-[11px] mr-2 ${isActive ? "text-emerald-400" : "text-zinc-500"}`}>
                          {section.num}
                        </span>
                        {section.title}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Legal Sections */}
            <article className="lg:col-span-9 space-y-12">
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-28 pb-10 border-b border-zinc-800/80 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-baseline gap-2.5 mb-4">
                    <span className="text-lg md:text-xl font-semibold text-zinc-400 tabular-nums">
                      {section.num}.
                    </span>
                    <h2 className="text-xl md:text-2xl font-semibold tracking-tight text-blue-400">
                      {section.title}
                    </h2>
                  </div>
                  <div className="max-w-3xl">{renderContent(section.content)}</div>
                </section>
              ))}

              {/* Simple Contact Box */}
              <div className="pt-8 border-t border-zinc-800 flex flex-wrap gap-x-6 gap-y-3 text-sm text-zinc-400">
                <a
                  href="mailto:hello@oomalabs.com"
                  className="inline-flex items-center gap-2 text-zinc-300 hover:text-emerald-400 transition-colors"
                >
                  <Mail className="w-4 h-4 text-emerald-400" />
                  <span>hello@oomalabs.com</span>
                </a>
                <a
                  href="tel:+919381167058"
                  className="inline-flex items-center gap-2 text-zinc-300 hover:text-blue-400 transition-colors"
                >
                  <Phone className="w-4 h-4 text-blue-400" />
                  <span>+91 93811 67058</span>
                </a>
                <a
                  href="https://wa.me/919492827058"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-zinc-300 hover:text-emerald-400 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <span>WhatsApp Support</span>
                </a>
              </div>
            </article>
          </div>
        </div>
      </main>

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
          className="fixed bottom-6 right-6 z-40 w-10 h-10 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 flex items-center justify-center shadow-lg transition-colors"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      <Footer />
    </div>
  );
};

export default TermsOfService;
