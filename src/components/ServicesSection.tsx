import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { CheckCircle2, ChevronDown } from "lucide-react";
import GlassIcon, { type GlassIconName } from "./GlassIcon";

const serviceCategories: ServiceCategory[] = [
  {
    icon: "development",
    title: "Development Services",
    color: "text-[#4285F4]",
    bg: "bg-[#4285F4]/10",
    items: [
      "Website Development",
      "E-commerce Excellence",
      "Web App Engineering",
      "Android App Development",
      "High-Conversion Landing Pages"
    ]
  },
  {
    icon: "software",
    title: "Custom Software",
    color: "text-[#34A853]",
    bg: "bg-[#34A853]/10",
    items: [
      "CRM Development",
      "ERP Systems & Business Tools",
      "Booking & Appointment Systems",
      "Inventory Management Systems",
      "Admin Dashboards"
    ]
  },
  {
    icon: "business",
    title: "Business Support",
    color: "text-[#FBBC05]",
    bg: "bg-[#FBBC05]/10",
    items: [
      "MVP Development for Startups",
      "SaaS Product Engineering",
      "Custom Automation Tools",
      "Internal Business Tools"
    ]
  },
  {
    icon: "integration",
    title: "Integration Services",
    color: "text-[#EA4335]",
    bg: "bg-[#EA4335]/10",
    items: [
      "Payment Gateway Integration",
      "Custom API Integration",
      "WhatsApp Business Automation",
      "AI Chatbot Integration",
      "Google Sheets & CRM Sync"
    ]
  },
  {
    icon: "maintenance",
    title: "Support & Maintenance",
    color: "text-[#4285F4]",
    bg: "bg-[#4285F4]/10",
    items: [
      "Website Maintenance",
      "App Updates & Bug Fixing",
      "Hosting & Server Setup",
      "Performance Optimization"
    ]
  },
  {
    icon: "design",
    title: "Design & Branding",
    color: "text-[#34A853]",
    bg: "bg-[#34A853]/10",
    items: [
      "UI/UX Interface Design",
      "Logo & Brand Identity",
      "High-Impact Landing Page Design",
      "Content Upload & Management"
    ]
  },
  {
    icon: "ai",
    title: "AI & Automation",
    color: "text-[#FBBC05]",
    bg: "bg-[#FBBC05]/10",
    items: [
      "AI Chatbot Development",
      "AI Customer Support Bots",
      "Workflow Automation (Zapier, Make, n8n)"
    ]
  }
];

interface ServiceCategory {
  icon: GlassIconName;
  title: string;
  color: string;
  bg: string;
  items: string[];
}

const getClayStyle = (colorClass: string) => {
  if (colorClass.includes("4285F4")) {
    return {
      bg: "bg-[#4285F4]",
      iconColor: "text-white",
      shadow: "inset 4px 4px 8px rgba(255, 255, 255, 0.45), inset -4px -4px 8px rgba(0, 0, 0, 0.35), 0 12px 24px rgba(66, 133, 244, 0.35)",
    };
  }
  if (colorClass.includes("34A853")) {
    return {
      bg: "bg-[#34A853]",
      iconColor: "text-white",
      shadow: "inset 4px 4px 8px rgba(255, 255, 255, 0.45), inset -4px -4px 8px rgba(0, 0, 0, 0.35), 0 12px 24px rgba(52, 168, 83, 0.35)",
    };
  }
  if (colorClass.includes("FBBC05")) {
    return {
      bg: "bg-[#FBBC05]",
      iconColor: "text-amber-950",
      shadow: "inset 4px 4px 8px rgba(255, 255, 255, 0.6), inset -4px -4px 8px rgba(0, 0, 0, 0.25), 0 12px 24px rgba(251, 188, 5, 0.35)",
    };
  }
  if (colorClass.includes("EA4335")) {
    return {
      bg: "bg-[#EA4335]",
      iconColor: "text-white",
      shadow: "inset 4px 4px 8px rgba(255, 255, 255, 0.45), inset -4px -4px 8px rgba(0, 0, 0, 0.35), 0 12px 24px rgba(234, 67, 53, 0.35)",
    };
  }
  return {
    bg: "bg-white/10",
    iconColor: "text-white",
    shadow: "none",
  };
};

const ServiceCard = ({ category, index }: { category: ServiceCategory; index: number }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
      onClick={() => setIsExpanded(!isExpanded)}
      className={`relative group bg-[#0a0a0a] border border-white/10 rounded-[2.5rem] p-8 transition-all duration-500 cursor-pointer overflow-hidden ${
        isExpanded ? "border-white/20 shadow-[0_0_40px_rgba(255,255,255,0.05)] -translate-y-4" : "hover:border-white/20"
      }`}
    >
      <div className="relative z-10">
        <div className="flex flex-col items-center text-center gap-6">
          <motion.div
            animate={{
              scale: isExpanded ? 1.12 : 1,
              rotate: isExpanded ? 4 : 0
            }}
            className="flex items-center justify-center transition-transform duration-500"
          >
            <GlassIcon name={category.icon} size={74} />
          </motion.div>
          
          <div className="flex flex-col items-center gap-2">
            <h3 className="text-2xl font-bold text-white font-display transition-colors">
              {category.title}
            </h3>
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0, opacity: isExpanded ? 0 : 1 }}
              className="mt-3 animate-bounce"
            >
              <ChevronDown className={`w-8 h-8 ${category.color} transition-all`} />
            </motion.div>
          </div>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: "auto", marginTop: 24 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-white/5 pt-6"
            >
              <ul className="space-y-4">
                {category.items.map((item: string, idx: number) => (
                  <motion.li 
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="flex items-center gap-3 group/item"
                  >
                    <CheckCircle2 className={`w-4 h-4 ${category.color} opacity-40 shrink-0`} />
                    <span className="text-white/70 text-sm font-medium">
                      {item}
                    </span>
                  </motion.li>
                ))}
              </ul>
              
              <div className="mt-8">
                <RouterLink
                  to="/portal"
                  onClick={(e) => e.stopPropagation()}
                  className={`inline-flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase ${category.color} animate-pulse hover:opacity-80 transition-opacity`}
                >
                  Start Your Project →
                </RouterLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <ul className="sr-only" aria-label={`${category.title} services`}>
          {category.items.map((item: string, idx: number) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>
      
      {/* Decorative background accent */}
      <div className={`absolute inset-0 ${category.color.replace('text-', 'bg-')}/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none`} />
    </motion.div>
  );
};

const ServicesSection = () => {
  const [allowMotion, setAllowMotion] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAllowMotion(false);
    }
  }, []);

  return (
    <section id="services" className="pt-12 md:pt-24 pb-4 sm:pb-6 md:pb-10 bg-[#050505] relative overflow-hidden stitch-grid">
      {/* Seamlessly blended looping dot-wave background behind heading */}
      {allowMotion && (
        <div
          aria-hidden="true"
          className="absolute -top-4 inset-x-0 h-[300px] sm:h-[360px] md:h-[460px] pointer-events-none select-none overflow-hidden z-0"
          style={{
            maskImage:
              "radial-gradient(ellipse 76% 74% at 50% 48%, #000 42%, rgba(0,0,0,0.6) 72%, transparent 98%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 76% 74% at 50% 48%, #000 42%, rgba(0,0,0,0.6) 72%, transparent 98%)",
          }}
        >
          <video
            autoPlay
            loop
            muted
            playsInline
            disablePictureInPicture
            tabIndex={-1}
            preload="metadata"
            className="w-full h-full object-cover object-center opacity-65 md:opacity-90 contrast-150 md:contrast-[1.65] brightness-95 mix-blend-screen pointer-events-none"
          >
            <source src="/services-bg-loop.mp4" type="video/mp4" />
          </video>

          {/* Smooth 4-sided edge fades (extra soft on mobile, crisper on desktop) */}
          <div className="absolute top-0 inset-x-0 h-24 sm:h-20 md:h-16 bg-gradient-to-b from-[#050505] via-[#050505]/80 to-transparent pointer-events-none" />
          <div className="absolute bottom-0 inset-x-0 h-24 sm:h-20 md:h-16 bg-gradient-to-t from-[#050505] via-[#050505]/80 to-transparent pointer-events-none" />
          <div className="absolute left-0 inset-y-0 w-16 sm:w-20 md:w-20 bg-gradient-to-r from-[#050505] via-[#050505]/70 to-transparent pointer-events-none" />
          <div className="absolute right-0 inset-y-0 w-16 sm:w-20 md:w-20 bg-gradient-to-l from-[#050505] via-[#050505]/70 to-transparent pointer-events-none" />
        </div>
      )}

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-[#4285F4]/5 blur-[150px] rounded-full pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-8 md:mb-20 text-center"
        >
          <h2 className="font-display font-bold text-responsive-h2 text-white mt-2 md:mt-4 tracking-tighter">
            Elevate Your <span className="text-gradient-google">Business</span> with Ooma.
          </h2>
          <p className="text-responsive-body text-white/75 max-w-2xl mx-auto mt-3 md:mt-6 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
            Hover or click to explore our specialized engineering services.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          {serviceCategories.map((category, i) => (
            <ServiceCard key={i} category={category} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;


