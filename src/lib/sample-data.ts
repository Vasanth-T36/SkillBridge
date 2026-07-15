export type Student = {
  id: string;
  name: string;
  initials: string;
  color: string;
  college: string;
  degree: string;
  year: string;
  department: string;
  bio: string;
  skills: string[];
  credits: number;
  reputation: number;
  badges: string[];
  projectsCompleted: number;
  followers: number;
};

const palette = [
  "from-blue-500 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-violet-500 to-purple-600",
  "from-cyan-500 to-blue-600",
  "from-fuchsia-500 to-pink-600",
  "from-lime-500 to-emerald-600",
];

const initialsOf = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const mk = (i: number, s: Omit<Student, "initials" | "color" | "id">): Student => ({
  id: `s${i}`,
  initials: initialsOf(s.name),
  color: palette[i % palette.length],
  ...s,
});

export const students: Student[] = [
  mk(0, {
    name: "Aarav Sharma",
    college: "IIT Bombay",
    degree: "B.Tech",
    year: "3rd Year",
    department: "Computer Science",
    bio: "Backend engineer in the making. Love distributed systems, Go, and clean APIs.",
    skills: ["Node.js", "Go", "PostgreSQL", "Docker", "Kubernetes", "GraphQL"],
    credits: 840,
    reputation: 94,
    badges: ["Backend Expert", "Open Source Hero", "500 Credits"],
    projectsCompleted: 12,
    followers: 428,
  }),
  mk(1, {
    name: "Meera Iyer",
    college: "NIT Trichy",
    degree: "B.Tech",
    year: "Final Year",
    department: "Information Technology",
    bio: "Designer-developer hybrid. Ship pixel-perfect Flutter apps and design systems.",
    skills: ["Flutter", "Dart", "Figma", "UI/UX", "Firebase"],
    credits: 1220,
    reputation: 97,
    badges: ["Flutter Developer", "UI Expert", "Mentor"],
    projectsCompleted: 18,
    followers: 812,
  }),
  mk(2, {
    name: "Rohan Verma",
    college: "BITS Pilani",
    degree: "B.E.",
    year: "2nd Year",
    department: "Electronics",
    bio: "ML researcher exploring vision transformers and edge inference.",
    skills: ["Python", "PyTorch", "TensorFlow", "OpenCV", "CUDA"],
    credits: 560,
    reputation: 88,
    badges: ["AI Engineer", "Hackathon Winner"],
    projectsCompleted: 8,
    followers: 305,
  }),
  mk(3, {
    name: "Ananya Rao",
    college: "VIT Vellore",
    degree: "B.Tech",
    year: "3rd Year",
    department: "CSE (AI/ML)",
    bio: "Full-stack + product. Built two campus startups. Always shipping.",
    skills: ["React", "TypeScript", "Next.js", "Tailwind", "Prisma", "AWS"],
    credits: 980,
    reputation: 92,
    badges: ["Top Contributor", "500 Credits"],
    projectsCompleted: 15,
    followers: 620,
  }),
  mk(4, {
    name: "Kabir Nair",
    college: "IIIT Hyderabad",
    degree: "B.Tech",
    year: "Final Year",
    department: "CSE",
    bio: "Security researcher. CTF captain. Loves reverse engineering.",
    skills: ["Cybersecurity", "Python", "Rust", "Linux", "Networking"],
    credits: 720,
    reputation: 90,
    badges: ["Cybersecurity Pro", "CTF Champion"],
    projectsCompleted: 10,
    followers: 412,
  }),
  mk(5, {
    name: "Ishita Kapoor",
    college: "Delhi Technological University",
    degree: "B.Tech",
    year: "3rd Year",
    department: "Software Engineering",
    bio: "Product designer building calm, human software. Notion enthusiast.",
    skills: ["Figma", "UI/UX", "Framer", "Design Systems", "Illustration"],
    credits: 660,
    reputation: 91,
    badges: ["UI Expert", "Mentor"],
    projectsCompleted: 9,
    followers: 540,
  }),
  mk(6, {
    name: "Devansh Patel",
    college: "IIT Madras",
    degree: "Dual Degree",
    year: "4th Year",
    department: "Computer Science",
    bio: "Cloud + DevOps. Kubernetes contributor. AWS Community Builder.",
    skills: ["AWS", "Kubernetes", "Terraform", "Go", "Node.js"],
    credits: 1050,
    reputation: 95,
    badges: ["Cloud Architect", "Open Source Hero", "Mentor"],
    projectsCompleted: 14,
    followers: 730,
  }),
  mk(7, {
    name: "Sara Khan",
    college: "Manipal Institute of Technology",
    degree: "B.Tech",
    year: "2nd Year",
    department: "Data Science",
    bio: "Data storyteller. Kaggle grandmaster in training.",
    skills: ["Python", "Pandas", "SQL", "Tableau", "Machine Learning"],
    credits: 480,
    reputation: 86,
    badges: ["Data Wizard", "100 Credits"],
    projectsCompleted: 7,
    followers: 260,
  }),
];

export const currentUser = students[3];

export type Project = {
  id: string;
  title: string;
  summary: string;
  description: string;
  ownerId: string;
  status: "Open" | "In Progress" | "Completed";
  credits: number;
  duration: string;
  skills: string[];
  roles: string[];
  applicants: number;
  spots: number;
  category: string;
  postedAt: string;
};

export const projects: Project[] = [
  {
    id: "p1",
    title: "AI Resume Analyzer",
    summary: "Analyze resumes with LLMs, score against job descriptions, and suggest edits.",
    description:
      "We're building an open-source resume analyzer that ranks candidate resumes against a JD using embeddings + a lightweight reranker. Looking for a Flutter dev, a backend engineer, and a designer to ship an MVP in 30 days.",
    ownerId: "s0",
    status: "Open",
    credits: 100,
    duration: "30 days",
    skills: ["Flutter", "Firebase", "Figma", "Python"],
    roles: ["Flutter Developer", "Backend Developer", "UI Designer"],
    applicants: 18,
    spots: 3,
    category: "AI / ML",
    postedAt: "2 days ago",
  },
  {
    id: "p2",
    title: "Campus Marketplace App",
    summary: "A hyperlocal buy/sell app for college campuses with escrow via credits.",
    description:
      "Think Facebook Marketplace, but scoped to a single college. Sellers post, buyers request, credits handle trust. Native mobile + Node backend.",
    ownerId: "s1",
    status: "Open",
    credits: 140,
    duration: "45 days",
    skills: ["React Native", "Node.js", "MongoDB", "Stripe"],
    roles: ["Mobile Developer", "Backend Developer"],
    applicants: 24,
    spots: 2,
    category: "Mobile",
    postedAt: "5 hours ago",
  },
  {
    id: "p3",
    title: "Open-Source Study Planner",
    summary: "A Notion-style planner for students with spaced repetition built in.",
    description:
      "Web app with blocks, calendars, and a spaced-repetition engine. Contributing here counts as OSS experience. Weekly syncs on Discord.",
    ownerId: "s3",
    status: "In Progress",
    credits: 80,
    duration: "60 days",
    skills: ["React", "TypeScript", "PostgreSQL", "Tailwind"],
    roles: ["Frontend Developer", "Full-stack Developer"],
    applicants: 32,
    spots: 4,
    category: "Web",
    postedAt: "1 week ago",
  },
  {
    id: "p4",
    title: "Realtime Whiteboard for Teams",
    summary: "Figma-style multiplayer whiteboard using CRDTs. Team of 4.",
    description:
      "Building a lightweight collaborative whiteboard for student teams. Focus on smooth pointer sync, sticky notes, and export to PNG/PDF.",
    ownerId: "s6",
    status: "Open",
    credits: 160,
    duration: "40 days",
    skills: ["React", "WebRTC", "Yjs", "Node.js"],
    roles: ["Frontend Developer", "Realtime Engineer"],
    applicants: 11,
    spots: 2,
    category: "Web",
    postedAt: "3 days ago",
  },
  {
    id: "p5",
    title: "Cybersecurity CTF Platform",
    summary: "Host and score CTF events for college clubs. Docker-based challenges.",
    description:
      "A self-hostable CTF platform with dynamic scoring, team management, and Docker challenge sandboxes.",
    ownerId: "s4",
    status: "Open",
    credits: 120,
    duration: "50 days",
    skills: ["Django", "Docker", "PostgreSQL", "Vue"],
    roles: ["Backend Developer", "Security Engineer", "Frontend Developer"],
    applicants: 9,
    spots: 3,
    category: "Security",
    postedAt: "6 days ago",
  },
  {
    id: "p6",
    title: "Voice-First Note App",
    summary: "Record → transcribe → summarize lectures with on-device Whisper.",
    description:
      "Mobile-first app that records lectures, transcribes locally, and creates smart summaries. Privacy-first.",
    ownerId: "s2",
    status: "Open",
    credits: 90,
    duration: "35 days",
    skills: ["Swift", "Kotlin", "Whisper", "Python"],
    roles: ["iOS Developer", "Android Developer", "ML Engineer"],
    applicants: 15,
    spots: 3,
    category: "AI / ML",
    postedAt: "1 day ago",
  },
];

export type FeedPost = {
  id: string;
  authorId: string;
  time: string;
  content: string;
  tag?: "Achievement" | "Project" | "Hackathon" | "Learning" | "Question";
  likes: number;
  comments: number;
  shares: number;
};

export const feedPosts: FeedPost[] = [
  {
    id: "f1",
    authorId: "s1",
    time: "3h",
    tag: "Hackathon",
    content:
      "We won 1st place at Smart India Hackathon with our on-device translation app for rural schools. Huge shoutout to the team we found right here on SkillBridge. 🏆",
    likes: 342,
    comments: 41,
    shares: 22,
  },
  {
    id: "f2",
    authorId: "s6",
    time: "6h",
    tag: "Learning",
    content:
      "Just finished a 3-week deep-dive into eBPF. Sharing my notes and a small demo repo — the observability story on Linux keeps getting better.",
    likes: 128,
    comments: 14,
    shares: 9,
  },
  {
    id: "f3",
    authorId: "s3",
    time: "1d",
    tag: "Project",
    content:
      "Looking for a Figma-fluent designer to join our study-planner project. 60 days, 80 credits, remote, super collaborative team. Details in the marketplace!",
    likes: 96,
    comments: 27,
    shares: 5,
  },
  {
    id: "f4",
    authorId: "s2",
    time: "1d",
    tag: "Achievement",
    content:
      "Cleared the Kaggle Expert tier this week 🎯. Started six months ago with zero ML experience. Consistency > intensity.",
    likes: 214,
    comments: 33,
    shares: 8,
  },
  {
    id: "f5",
    authorId: "s5",
    time: "2d",
    tag: "Question",
    content:
      "What's your go-to stack for a design-heavy MVP in 2 weeks? Considering Next.js + tRPC + shadcn, but open to alternatives.",
    likes: 74,
    comments: 52,
    shares: 3,
  },
];

export const skillCategories = [
  { name: "Frontend", skills: ["React", "Vue", "Angular", "Next.js", "Tailwind", "TypeScript"] },
  { name: "Backend", skills: ["Node.js", "Go", "Java", "Spring Boot", "Django", "Rails"] },
  { name: "Mobile", skills: ["Flutter", "React Native", "Swift", "Kotlin"] },
  { name: "AI / ML", skills: ["Python", "PyTorch", "TensorFlow", "LangChain", "OpenCV"] },
  { name: "Cloud & DevOps", skills: ["AWS", "GCP", "Azure", "Docker", "Kubernetes", "Terraform"] },
  { name: "Data", skills: ["SQL", "PostgreSQL", "MongoDB", "Snowflake", "Airflow"] },
  { name: "Design", skills: ["Figma", "UI/UX", "Framer", "Illustration"] },
  { name: "Security", skills: ["Cybersecurity", "Networking", "Rust", "Linux"] },
];

export const badges = [
  { name: "Top Contributor", icon: "🏅", color: "bg-amber/15 text-amber-foreground" },
  { name: "Open Source Hero", icon: "🌟", color: "bg-emerald/15 text-emerald-foreground" },
  { name: "UI Expert", icon: "🎨", color: "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300" },
  { name: "Backend Expert", icon: "⚙️", color: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  { name: "Flutter Developer", icon: "📱", color: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300" },
  { name: "AI Engineer", icon: "🧠", color: "bg-violet-500/15 text-violet-700 dark:text-violet-300" },
  { name: "500 Credits", icon: "💎", color: "bg-brand/15 text-brand" },
  { name: "Hackathon Winner", icon: "🏆", color: "bg-amber/15 text-amber-foreground" },
  { name: "Mentor", icon: "🧭", color: "bg-emerald/15 text-emerald-foreground" },
];

export const notifications = [
  { id: "n1", type: "accept", title: "Aarav accepted your application", detail: "AI Resume Analyzer", time: "12m ago", unread: true },
  { id: "n2", type: "credit", title: "You earned +25 credits", detail: "5-star review from Meera on Campus Marketplace", time: "1h ago", unread: true },
  { id: "n3", type: "comment", title: "Kabir commented on your post", detail: "\"Great writeup — mind if I fork the repo?\"", time: "3h ago", unread: true },
  { id: "n4", type: "like", title: "12 people liked your update", detail: "Kaggle Expert tier achievement", time: "5h ago", unread: false },
  { id: "n5", type: "message", title: "New message from Ishita", detail: "\"Sent over the Figma. Loved the direction!\"", time: "Yesterday", unread: false },
  { id: "n6", type: "project", title: "Realtime Whiteboard closed applications", detail: "Team of 4 finalized", time: "2 days ago", unread: false },
];

export const conversations = [
  { id: "c1", withId: "s1", last: "Sent over the Figma. Loved the direction!", time: "2m", unread: 2 },
  { id: "c2", withId: "s0", last: "Let's sync tomorrow at 6 on the API contract.", time: "1h", unread: 0 },
  { id: "c3", withId: "s6", last: "Terraform module is up on the shared drive.", time: "3h", unread: 1 },
  { id: "c4", withId: "s4", last: "CTF challenge #4 is ready for review.", time: "1d", unread: 0 },
  { id: "c5", withId: "s2", last: "Trained the model overnight — 91% F1!", time: "1d", unread: 0 },
];

export const messages = [
  { id: "m1", fromId: "s1", text: "Hey! Loved your portfolio piece on onboarding flows.", time: "10:14" },
  { id: "m2", fromId: "s3", text: "Thanks Meera! I based it on the study planner work.", time: "10:15" },
  { id: "m3", fromId: "s1", text: "Would you be open to designing the profile section for our project?", time: "10:16" },
  { id: "m4", fromId: "s3", text: "Absolutely — send over the brief and I'll draft something by Friday.", time: "10:18" },
  { id: "m5", fromId: "s1", text: "Sent over the Figma. Loved the direction!", time: "10:22" },
];

export const applications = [
  { id: "a1", applicantId: "s1", projectTitle: "AI Resume Analyzer", role: "UI Designer", match: 96, credits: 1220, note: "Shipped 3 Flutter apps and led the design system at NIT-T's dev club." },
  { id: "a2", applicantId: "s6", projectTitle: "AI Resume Analyzer", role: "Backend Developer", match: 92, credits: 1050, note: "Deep experience in Node + Go microservices, contributed to Kubernetes." },
  { id: "a3", applicantId: "s2", projectTitle: "AI Resume Analyzer", role: "ML Engineer", match: 88, credits: 560, note: "Working on transformer-based ranking; happy to lead the model layer." },
  { id: "a4", applicantId: "s7", projectTitle: "AI Resume Analyzer", role: "Backend Developer", match: 74, credits: 480, note: "Learning Node, but strong in Python + FastAPI. Willing to pair up." },
];

export const creditHistory = [
  { id: "ch1", label: "5-star review from Meera", delta: 25, time: "1h", type: "in" },
  { id: "ch2", label: "Completed profile", delta: 20, time: "2d", type: "in" },
  { id: "ch3", label: "Daily login streak (14d)", delta: 28, time: "2d", type: "in" },
  { id: "ch4", label: "Posted project · Realtime Whiteboard", delta: -50, time: "3d", type: "out" },
  { id: "ch5", label: "Hackathon win · SIH 2025", delta: 150, time: "6d", type: "in" },
  { id: "ch6", label: "Featured project boost", delta: -20, time: "1w", type: "out" },
  { id: "ch7", label: "Referred Sara Khan", delta: 30, time: "2w", type: "in" },
];

export const colleges = [
  { name: "IIT Bombay", city: "Mumbai", students: 4820, projects: 312, color: "from-blue-600 to-indigo-700" },
  { name: "NIT Trichy", city: "Tiruchirappalli", students: 3120, projects: 218, color: "from-emerald-600 to-teal-700" },
  { name: "BITS Pilani", city: "Pilani", students: 2860, projects: 194, color: "from-amber-500 to-orange-600" },
  { name: "VIT Vellore", city: "Vellore", students: 5410, projects: 402, color: "from-rose-500 to-pink-600" },
  { name: "IIIT Hyderabad", city: "Hyderabad", students: 1980, projects: 156, color: "from-violet-500 to-purple-700" },
  { name: "IIT Madras", city: "Chennai", students: 3980, projects: 288, color: "from-cyan-500 to-blue-700" },
];
