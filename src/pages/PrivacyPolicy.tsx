import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface PolicySection {
  id: string;
  title: string;
  content: React.ReactNode;
}

const sections: PolicySection[] = [
  {
    id: "what-we-collect",
    title: "1. What we collect",
    content: (
      <>
        <p>We only collect what we need to talk with you, scope work, and run your client workspace:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong className="text-white/90">Contact &amp; project details:</strong> your name, email address, phone or WhatsApp number, company name, and project brief when you submit a quotation request, partnership inquiry, or freelance application.
          </li>
          <li>
            <strong className="text-white/90">Client Portal account:</strong> when you sign in with email or Google Sign-In, we store your name, email address, profile photo (if provided by Google), and the project details you enter during onboarding. We never see your Google password.
          </li>
          <li>
            <strong className="text-white/90">Project &amp; support records:</strong> milestones, comments, support tickets, ratings, referral codes, and invoice records connected to your project.
          </li>
          <li>
            <strong className="text-white/90">Basic technical logs:</strong> IP address, browser type, page path, and error diagnostics needed to keep the site fast, block spam, and fix bugs.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "2. How we use your information",
    content: (
      <>
        <ul className="list-disc pl-5 space-y-2">
          <li>Respond to your inquiries, prepare quotations, and deliver contracted software or design work.</li>
          <li>Give you access to your Client Portal workspace, milestones, invoices, and support threads.</li>
          <li>Send transactional emails (welcome messages, stage updates, invoice notices, and replies to tickets).</li>
          <li>Track valid referrals and apply milestone credits when earned.</li>
          <li>Prevent spam, abuse, and unauthorized access, and meet applicable Indian tax and legal requirements.</li>
        </ul>
        <p className="text-white/80">
          We never sell, rent, or trade your personal information to third parties.
        </p>
      </>
    ),
  },
  {
    id: "services-we-use",
    title: "3. Services we rely on",
    content: (
      <>
        <p>To run our website and Client Portal reliably, data passes through these providers under their own security controls:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-white/90">Cloudflare:</strong> global hosting, DNS, TLS encryption, and spam/security filtering.</li>
          <li><strong className="text-white/90">Supabase:</strong> database storage, authentication, and row-level access controls for the Client Portal.</li>
          <li><strong className="text-white/90">Google:</strong> optional Google Sign-In and consent-based Google Analytics.</li>
          <li><strong className="text-white/90">Resend &amp; Zoho Mail:</strong> transactional notifications and business email correspondence.</li>
          <li><strong className="text-white/90">Sentry:</strong> anonymous crash and error monitoring so we can catch broken pages quickly.</li>
        </ul>
      </>
    ),
  },
  {
    id: "cookies",
    title: "4. Cookies & consent",
    content: (
      <>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong className="text-white/90">Essential storage:</strong> keeps you signed in to the Client Portal and remembers your cookie preference.
          </li>
          <li>
            <strong className="text-white/90">Analytics (optional):</strong> Google Analytics runs in Consent Mode and is only enabled if you accept analytics cookies in our cookie banner.
          </li>
        </ul>
        <p>
          You can also clear or block cookies in your browser settings at any time. Disabling essential storage may sign you out of the Client Portal.
        </p>
      </>
    ),
  },
  {
    id: "security-retention",
    title: "5. Security & retention",
    content: (
      <>
        <p>
          All traffic is encrypted over HTTPS (TLS 1.2+), private portal routes are marked <code className="text-white/80 bg-white/5 px-1.5 py-0.5 rounded text-xs">no-store</code> and excluded from search engines, and database access is restricted per user via Supabase row-level security.
        </p>
        <p>
          When a Client Portal account is deleted from authentication, its profile and non-retained project records are automatically removed. We keep completed billing and GST invoice records only as long as required under Indian accounting and tax laws.
        </p>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "6. Your rights",
    content: (
      <>
        <p>You can email us anytime to:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Request a copy of the personal data we hold for you.</li>
          <li>Correct inaccurate or outdated account details.</li>
          <li>Ask us to delete your account and associated project data (excluding records we must keep by law).</li>
          <li>Withdraw consent for analytics or non-essential communications.</li>
        </ul>
      </>
    ),
  },
  {
    id: "contact",
    title: "7. Contact",
    content: (
      <>
        <p>Questions about this policy or your data? Reach our team directly — we aim to reply within 48 hours.</p>
        <ul className="space-y-2">
          <li>
            <strong className="text-white/90">Email:</strong>{" "}
            <a href="mailto:hello@oomalabs.com" className="text-white underline underline-offset-4 hover:text-zinc-300">
              hello@oomalabs.com
            </a>
          </li>
          <li>
            <strong className="text-white/90">Phone:</strong>{" "}
            <a href="tel:+919381167058" className="text-white underline underline-offset-4 hover:text-zinc-300">
              +91 93811 67058
            </a>
          </li>
          <li>
            <strong className="text-white/90">WhatsApp:</strong>{" "}
            <a
              href="https://wa.me/919492827058"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline underline-offset-4 hover:text-zinc-300"
            >
              +91 94928 27058
            </a>
          </li>
          <li>
            <strong className="text-white/90">Location:</strong> Hyderabad, Telangana, India
          </li>
        </ul>
      </>
    ),
  },
];

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <Navbar onOpenPartner={() => navigate("/free-quotation")} />
      <main id="main-content" tabIndex={-1} className="pt-28 md:pt-36 pb-20 md:pb-28">
        <article className="max-w-3xl mx-auto px-6 md:px-8">
          <header className="border-b border-white/10 pb-8 mb-10">
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-3">
              Privacy Policy
            </h1>
            <p className="text-sm text-zinc-400">
              Last updated: January 2027 · OOMA Labs, Hyderabad, India
            </p>
            <p className="mt-5 text-sm md:text-base text-zinc-300 leading-relaxed">
              This policy explains plainly what data OOMA Labs collects when you browse{" "}
              <a href="https://www.oomalabs.com" className="text-white underline underline-offset-4 hover:text-zinc-300">
                www.oomalabs.com
              </a>{" "}
              or use our Client Portal, why we collect it, and how to control or delete it. See also our{" "}
              <Link to="/terms-of-service" className="text-white underline underline-offset-4 hover:text-zinc-300">
                Terms of Service
              </Link>
              .
            </p>
          </header>

          <div className="space-y-10">
            {sections.map((section) => (
              <section key={section.id} id={section.id} className="space-y-3">
                <h2 className="text-lg md:text-xl font-semibold text-white tracking-tight">
                  {section.title}
                </h2>
                <div className="text-sm md:text-[15px] text-zinc-400 leading-relaxed space-y-3">
                  {section.content}
                </div>
              </section>
            ))}
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
