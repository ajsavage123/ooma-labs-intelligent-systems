import { motion } from "framer-motion";
import { Linkedin, Instagram, Mail } from "lucide-react";
import founderImg from "@/assets/WhatsApp Image 2026-07-15 at 2.42.06 PM.jpeg";

const quotePartA = "“At Ooma, we engineer the invisible digital threads that empower".split(" ");
const quoteHighlight = ["modern", "operations,"];
const quotePartB = "building innovative technology that shapes the perfect solution.”".split(" ");

const FounderSection = () => {
  const socialLinks = [
    {
      icon: Linkedin,
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/ajay-kumar-28ab50234?utm_source=share_via&utm_content=profile&utm_medium=member_android",
      color: "hover:text-[#0077B5]",
    },
    {
      icon: Instagram,
      label: "Instagram",
      href: "https://www.instagram.com/aj._.savage/",
      color: "hover:text-[#E4405F]",
    },
    {
      icon: Mail,
      label: "Email",
      href: "mailto:hello@oomalabs.com?body=Hi,%20I%20would%20like%20to%20know%20more%20about%20your%20services.%20I%20am%20looking%20for%20____________%20for%20my%20business.",
      color: "hover:text-[#EA4335]",
    },
  ];

  return (
    <section id="founder-section" className="py-12 md:py-36 bg-[#050505] relative overflow-hidden">
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-[#EA4335]/10 blur-[150px] rounded-full -mt-40 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 sm:px-6 md:px-12 relative z-10">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-12 lg:gap-20 items-center">
          {/* Left — Visual (triggers its own scroll reveal) */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left relative z-10 w-full">
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="relative group w-full max-w-md mx-auto lg:mx-0"
            >
              {/* Photo Card */}
              <div className="relative aspect-[4/5] bg-[#111] border border-white/10 rounded-[2.25rem] sm:rounded-[3rem] overflow-hidden transition-all duration-700 shadow-2xl group-hover:border-white/20">
                <img
                  src={founderImg}
                  alt="Ajay Kumar .Narava"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000"
                />

                {/* Soft bottom gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />

                <div className="absolute bottom-8 sm:bottom-10 left-6 sm:left-8 right-6 sm:right-8 text-left z-20">
                  <div className="w-10 sm:w-12 h-[3px] bg-[#EA4335] mb-3" />
                  <p className="text-white font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap">
                    Ajay Kumar .Narava
                  </p>
                  <p className="text-white/60 font-mono text-[10px] tracking-widest uppercase mt-1">
                    Founding Director
                  </p>
                </div>
              </div>

              {/* Floating Socials */}
              <div className="absolute -bottom-5 right-3 sm:right-4 lg:-right-8 flex flex-row lg:flex-col gap-2.5 sm:gap-4 z-30 justify-center">
                {socialLinks.map((social, i) => (
                  <motion.a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ delay: 0.15 + i * 0.08, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className={`w-12 h-12 sm:w-14 sm:h-14 bg-[#0a0a0a] border border-white/10 rounded-2xl flex items-center justify-center text-white/50 hover:text-white ${social.color} hover:border-white/30 transition-all cursor-pointer shadow-xl`}
                  >
                    <social.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </motion.a>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right — Info Card (independent scroll reveal so mobile always sees it animate!) */}
          <div className="lg:col-span-7 w-full">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#0a0a0a] border border-white/10 p-6 sm:p-10 md:p-14 rounded-[2rem] sm:rounded-[3rem] md:rounded-[4rem] relative overflow-hidden text-center lg:text-left shadow-2xl"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#4285F4]/5 blur-[100px] rounded-full pointer-events-none" />

              {/* Name — smooth letter stagger */}
              <motion.h3
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.4 }}
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.03 } },
                }}
                className="text-[clamp(1.3rem,5.6vw,3rem)] font-black text-white mb-4 sm:mb-6 font-display tracking-tight whitespace-nowrap"
              >
                {"Ajay Kumar .Narava".split("").map((char, i) => (
                  <motion.span
                    key={i}
                    variants={{
                      hidden: { opacity: 0, y: 18 },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
                      },
                    }}
                    className="inline-block"
                  >
                    {char === " " ? "\u00A0" : char}
                  </motion.span>
                ))}
              </motion.h3>

              {/* Title — line draws then label slides in */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.5 }}
                className="flex items-center justify-center lg:justify-start gap-3 sm:gap-4 mb-6 sm:mb-10"
              >
                <motion.div
                  variants={{
                    hidden: { scaleX: 0 },
                    visible: { scaleX: 1, transition: { duration: 0.45, ease: "easeOut" } },
                  }}
                  className="h-[2px] w-8 sm:w-12 bg-[#EA4335] origin-left shrink-0"
                />
                <motion.span
                  variants={{
                    hidden: { opacity: 0, x: -12 },
                    visible: { opacity: 1, x: 0, transition: { duration: 0.4, delay: 0.15 } },
                  }}
                  className="text-[11px] sm:text-sm tracking-[0.14em] sm:tracking-widest uppercase text-[#EA4335] font-black"
                >
                  Founder &amp; Lead Architect
                </motion.span>
              </motion.div>

              {/* Quote — silky GPU word-by-word cascade (no heavy mobile blur lag) */}
              <motion.p
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.032, delayChildren: 0.1 } },
                }}
                className="text-[1.3rem] sm:text-3xl lg:text-[2.65rem] text-white leading-[1.3] sm:leading-[1.18] font-display font-bold sm:font-black tracking-tight text-balance mb-6 sm:mb-8"
              >
                {quotePartA.map((word, i) => (
                  <motion.span
                    key={`a-${i}`}
                    variants={{
                      hidden: { opacity: 0, y: 12 },
                      visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
                    }}
                    className="inline-block mr-[0.26em]"
                  >
                    {word}
                  </motion.span>
                ))}
                {quoteHighlight.map((word, i) => (
                  <motion.span
                    key={`h-${i}`}
                    variants={{
                      hidden: { opacity: 0, y: 12 },
                      visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
                    }}
                    className="text-gradient-google inline-block mr-[0.26em]"
                  >
                    {word}
                  </motion.span>
                ))}
                {quotePartB.map((word, i) => (
                  <motion.span
                    key={`b-${i}`}
                    variants={{
                      hidden: { opacity: 0, y: 12 },
                      visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
                    }}
                    className="inline-block mr-[0.26em]"
                  >
                    {word}
                  </motion.span>
                ))}
              </motion.p>

              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                whileInView={{ scaleX: 1, opacity: 0.6 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.6, delay: 0.45, ease: "easeOut" }}
                className="mt-8 sm:mt-10 w-full max-w-xs mx-auto lg:mx-0 origin-left"
              >
                <div className="h-[2px] w-full rounded-full bg-gradient-to-r from-[#4285F4] via-[#34A853] via-[#FBBC05] to-[#EA4335]" />
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FounderSection;
