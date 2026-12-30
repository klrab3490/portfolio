export interface Role {
  title: string;
  org: string;
  /** Short label under the title, e.g. "Part-time" or "Self-employed". */
  type?: string;
  href?: string;
  /** First month of the role, as YYYY-MM. */
  start: string;
  /** Last month of the role, as YYYY-MM; omit while it is ongoing. */
  end?: string;
  highlights: string[];
  tech: string[];
}

export const PROFILE = {
  name: "Rahul A B",
  handle: "klrab3490",
  role: "AI Engineer & Full-Stack Developer",
  headline: "Building agentic AI systems, full-stack products, and embedded hardware.",
  summary:
    "I build agentic AI applications, multi-agent workflows, and scalable full-stack products, with a hardware side in Arduino and ESP32. Based in Kerala, focused on clean engineering and thoughtful interfaces.",
  quote:
    "In the journey of life, obstacles are but stepping stones. Embrace the present, for it shapes your tomorrow.",
  bio: "Rahul A B is an AI Engineer at Intrium and a Computer Science and Engineering graduate from Sahrdaya College of Engineering & Technology, Kerala. He builds agentic applications with LangGraph and LangChain, backend services in FastAPI and Node.js, Next.js front ends, and embedded hardware projects using Arduino and ESP32.",
  socials: [
    { label: "GitHub", href: "https://github.com/klrab3490" },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/rahul-a-b-0044b1232/",
    },
    { label: "Instagram", href: "https://www.instagram.com/kl.rab_3490/" },
    { label: "Facebook", href: "https://www.facebook.com/rahul.bushi/" },
  ],
  skills: [
    {
      group: "AI & Agentic Systems",
      items: [
        "LangChain",
        "LangGraph",
        "LangSmith",
        "RAG",
        "Multi-Agent Systems",
        "Prompt Engineering",
        "MCP",
      ],
    },
    {
      group: "Front-End",
      items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "ShadCN UI", "Motion"],
    },
    {
      group: "Back-End & Data",
      items: [
        "FastAPI",
        "Node.js",
        "Express.js",
        "PostgreSQL",
        "MongoDB",
        "Supabase",
        "Vector Databases",
      ],
    },
    {
      group: "DevOps & Tooling",
      items: ["Docker", "Kubernetes", "GCP", "CI/CD", "Git", "Electron"],
    },
    {
      group: "Languages",
      items: ["Python", "TypeScript", "JavaScript", "SQL", "C++"],
    },
    {
      group: "Embedded & IoT",
      items: ["ESP32", "Arduino", "RFID", "Sensors", "PCB Design"],
    },
  ],
  experience: [
    {
      title: "AI Engineer",
      org: "Intrium (formerly Genzoic Inc)",
      href: "https://intrium.ai",
      start: "2025-08",
      highlights: [
        "Build agentic AI applications and multi-agent systems with LangGraph and LangChain: tool calling, memory persistence, context routing, and autonomous decision flows.",
        "Develop RAG pipelines, structured extraction, and memory systems for long-running agents, traced and evaluated in production with LangSmith.",
        "Ship FastAPI and async Python backends with Next.js front ends, containerized with Docker on cloud and Kubernetes.",
        "Delivered daily operational AI for Upside Health, piping Zomato, POS, and internal data into Snowflake for sales forecasting and inventory optimization.",
      ],
      tech: ["LangGraph", "LangChain", "LangSmith", "FastAPI", "PostgreSQL", "Next.js", "Docker", "Snowflake"],
    },
    {
      title: "MERN Stack Developer",
      org: "Techmaghi",
      type: "Part-time",
      href: "https://techmaghi.com",
      start: "2025-07",
      end: "2026-02",
      highlights: [
        "Built modular, scalable front-end components with React and Tailwind CSS.",
        "Developed REST APIs and backend services with Node.js, Express, and MongoDB.",
        "Worked across full-stack features, database management, and deployment alongside UI/UX designers.",
      ],
      tech: ["React", "Node.js", "Express", "MongoDB", "Tailwind CSS"],
    },
    {
      title: "Freelance IoT Developer",
      org: "Self-employed",
      start: "2024-03",
      highlights: [
        "Developed an ESP32-based environmental control system driven by sensor data.",
        "Refined and optimized the product with industrial professionals, covering PCB design, communication protocols, and embedded integration.",
      ],
      tech: ["ESP32", "Sensors", "PCB Design", "C++"],
    },
    {
      title: "Freelance Web Developer",
      org: "Independent client projects",
      start: "2024-02",
      highlights: [
        "Design and maintain responsive front ends for client projects, with reusable components and performance tuning.",
        "Collaborate on UI/UX decisions and deployment workflows.",
      ],
      tech: ["React", "Tailwind CSS", "JavaScript"],
    },
  ] satisfies Role[],
  internships: [
    {
      title: "Embedded Programmer Intern",
      org: "GNI Labs LLP",
      href: "https://startups.startupmission.in/startups/pm3me",
      start: "2025-01",
      end: "2025-06",
      highlights: [
        "Selected for a six-month embedded programming internship on academic merit.",
        "Designed, tested, and deployed microcontroller-based projects with the engineering team, working on real-time firmware and performance evaluation.",
      ],
      tech: ["Embedded Systems", "Firmware", "Microcontrollers"],
    },
    {
      title: "Front-End Developer Intern",
      org: "Flora Extracts",
      href: "https://floraextracts.us",
      start: "2024-02",
      end: "2024-06",
      highlights: [
        "Built user-centric, responsive interfaces across multiple projects.",
        "Worked with design and development teams to improve usability and visual appeal.",
      ],
      tech: ["React", "JavaScript", "HTML", "CSS"],
    },
  ] satisfies Role[],
  education: [
    {
      title: "B.Tech in Computer Science & Engineering",
      place: "Sahrdaya College of Engineering & Technology, Kodakara",
      period: "2021 – 2025",
      board: "KTU",
    },
    {
      title: "6th Standard to +2",
      place: "Holy Grace Academy, Mala",
      period: "2015 – 2021",
      board: "CBSE",
    },
    {
      title: "Kindergarten to 5th Standard",
      place: "India School Ajman, UAE",
      period: "2008 – 2015",
      board: "CBSE",
    },
  ],
  volunteering: [
    {
      role: "Link Representative",
      org: "IEEE Sahrdaya SB",
      period: "2024 – 2025",
    },
    {
      role: "Membership Development Coordinator",
      org: "IEEE Sahrdaya SB",
      period: "2023 – 2024",
    },
    {
      role: "Vice Chair, PES Society",
      org: "IEEE Sahrdaya SB",
      period: "2022 – 2023",
    },
  ],
};
