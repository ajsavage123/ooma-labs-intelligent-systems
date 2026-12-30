import { motion } from "framer-motion";
import GlassIcon, { type GlassIconName } from "./GlassIcon";

const sectors: {
  icon: GlassIconName;
  label: string;
  desc: string;
}[] = [
  { icon: "global", label: "Global Impact", desc: "Scaling solutions far beyond local constraints." },
  { icon: "human", label: "Human Centric", desc: "Technology designed for real-world field practitioners." },
  { icon: "response", label: "Informed Response", desc: "Data-driven decisions during critical operations." },
  { icon: "innovation", label: "Infinite Innovation", desc: "A continuous flow of purposeful tech builds." },
];

const VisionSection = () => {
  return (
    <section id="vision" className="py-12 md:py-32 bg-[#050505] relative overflow-hidden">
      <div className="absolute top-1/2 left-0 w-full h-1/2 bg-[#0a0a0a] border-y border-white/5 skew-y-6 -translate-y-1/2 z-0" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        <div className="flex flex-col lg:grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          <div className="text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mb-8"
            >
              <span className="glass-pill">Our Vision</span>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="text-responsive-h2 font-bold text-white mb-8 sm:mb-10 sm:leading-[0.85] font-display"
            >
              Infinite <br className="hidden sm:block" />
              <span className="text-gradient-google">Potential</span> for{" "}
              <br className="hidden sm:block" />
              <span className="text-white">Real</span> Change.
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="text-xl mx-auto lg:mx-0 text-white/60 leading-relaxed max-w-lg mb-12 font-medium"
            >
              Ooma Labs transcends boundaries. We are architecting a global network of platforms where precise field-level coordination meets human-centric execution.
            </motion.p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-2 gap-4 md:gap-8 relative">
            <div className="absolute inset-0 bg-[#4285F4]/10 blur-[120px] pointer-events-none rounded-full scale-150" />
            {sectors.map((sector, i) => (
              <motion.div
                key={sector.label}
                initial={{ opacity: 0, y: 26, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.5,
                  delay: i * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -6, transition: { duration: 0.25 } }}
                className="bg-[#050505] p-6 md:p-10 rounded-[2rem] md:rounded-[2.5rem] border border-white/10 flex flex-col items-center text-center group hover:border-white/25 transition-colors duration-300"
              >
                <div className="mb-4 md:mb-6 group-hover:scale-110 transition-transform duration-300">
                  <GlassIcon name={sector.icon} size={64} />
                </div>
                <h3 className="text-lg md:text-xl font-bold text-white mb-2 md:mb-3 font-display">
                  {sector.label}
                </h3>
                <p className="text-white/60 text-xs md:text-sm leading-relaxed">
                  {sector.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default VisionSection;
