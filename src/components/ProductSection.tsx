import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import rakshith from "@/assets/rakshith.jpg";
import medexpert from "@/assets/medexpert.jpg";
import codebluer from "@/assets/codebluer.jpg";

interface Project {
  name: string;
  category: string;
  description: string;
  accent: string;
  image: string;
  link: string;
}

const projects: Project[] = [
  {
    name: "Rakshith 360",
    category: "Emergency Response",
    description:
      "Helps ambulances and hospitals stay in sync during emergencies — live routing, patient details, and faster handoffs when every minute counts.",
    accent: "text-[#EA4335]",
    image: rakshith,
    link: "https://rakshith360.vercel.app/",
  },
  {
    name: "MedExpert",
    category: "Healthcare Hiring",
    description:
      "Connects hospitals and clinics with verified doctors, nurses, and medical staff without the usual back-and-forth.",
    accent: "text-[#34A853]",
    image: medexpert,
    link: "https://medexpert.rf.gd/",
  },
  {
    name: "CodeBlueR",
    category: "Clinician Network",
    description:
      "A place for emergency medical professionals to share field experience, discuss real cases, and learn from each other.",
    accent: "text-[#4285F4]",
    image: codebluer,
    link: "https://codebluer.vercel.app/",
  },
];

const ProjectCard = ({ project, index }: { project: Project; index: number }) => {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: [0.16, 1, 0.3, 1] }}
      className="group w-full flex flex-col md:flex-row gap-5 sm:gap-7 md:gap-9 items-center rounded-[1.75rem] sm:rounded-[2.25rem] bg-[#0a0a0a] border border-white/10 hover:border-white/20 p-4 sm:p-5 md:p-6 transition-colors duration-300"
    >
      {/* Crisp, un-blurred screenshot */}
      <a
        href={project.link}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full md:w-[44%] relative overflow-hidden aspect-[16/10] rounded-[1.25rem] sm:rounded-[1.5rem] bg-[#111] border border-white/10 shrink-0 block"
      >
        <img
          src={project.image}
          alt={`${project.name} preview`}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500 ease-out"
        />
      </a>

      {/* Clean human copy */}
      <div className="w-full md:w-[56%] flex flex-col justify-center px-1 sm:px-2 py-1">
        <span className={`text-xs font-semibold tracking-wide ${project.accent} mb-2`}>
          {project.category}
        </span>

        <h3 className="text-2xl sm:text-3xl font-bold text-white font-display tracking-tight mb-3">
          {project.name}
        </h3>

        <p className="text-white/65 text-sm sm:text-base leading-relaxed mb-6 max-w-lg">
          {project.description}
        </p>

        <a
          href={project.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 w-fit px-5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 hover:border-white/30 text-white text-sm font-semibold transition-all duration-200"
        >
          <span>Visit site</span>
          <ArrowUpRight className="w-4 h-4 text-white/70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>
      </div>
    </motion.article>
  );
};

const PortfolioSection = () => {
  return (
    <section id="portfolio" className="py-12 md:py-24 bg-[#050505] relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-5 sm:px-6 md:px-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 md:mb-14 text-center flex flex-col items-center"
        >
          <span className="glass-pill mb-5">Selected Work</span>

          <h2 className="font-display font-bold text-responsive-h2 text-white tracking-tight">
            Things we&apos;ve actually built.
          </h2>

          <p className="text-responsive-body text-white/55 max-w-xl mx-auto mt-3 md:mt-4">
            Live products running in the real world — click any of them to try it yourself.
          </p>
        </motion.div>

        {/* Project List */}
        <div className="flex flex-col gap-5 sm:gap-6 md:gap-7 w-full">
          {projects.map((project, i) => (
            <ProjectCard key={project.name} project={project} index={i} />
          ))}
        </div>

        {/* Clean non-neon footer action */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="mt-10 md:mt-14 text-center flex justify-center"
        >
          <a
            href="https://wa.me/919492827058?text=Hi%20Ooma%20Labs!%20I'd%20like%20to%20see%20more%20of%20your%20work."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#050505] hover:bg-white/90 font-semibold text-sm transition-colors duration-200"
          >
            <span>Ask to see more work</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default PortfolioSection;
