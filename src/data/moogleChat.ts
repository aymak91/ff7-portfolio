export type MoogleChatEntry = {
  id: string;
  prompt: string;
  answer: string;
};

export const moogleChatEntries: MoogleChatEntry[] = [
  {
    id: "who",
    prompt: "Tell me about Alex.",
    answer:
      "Alex is a software engineer, educator, and community builder in the SF Bay Area. He has an Alaskan Malamute named Lotus who is a little too smart for her own good. He loves working with talented people and has helped build communities, most notably a Discord server for un(PTO), which has reached thousands of participants and gained significant media attention since launch. He also enjoys solving chess puzzles, though you probably shouldn't ask him what his ELO is.",
  },
  {
    id: "lotus",
    prompt: "Tell me about Lotus.",
    answer: "Lotus is a 7-year-old Alaskan Malamute who understands that she is cute enough that most people will give her what she wants, but she is also smart enough to get what she wants anyways. She has learned how to open the pantry door and started hiding treats around the house. She also has an adventurous side and has been found in odd places such as under the bed or on the roof of the house.",
  },
  {
    id: "dijkstra",
    prompt: "What's Alex working on?",
    answer: "Alex is currently working on an AI mock interview platform. He is partnering with education organizations and career departments at universities to help students prepare for interviews. If you are interested in partnering with him or being an early user of the platform, you should reach out to him on the Contact page!",
  },
  {
    id: "ai",
    prompt: "What's Alex's thoughts on AI?",
    answer: "Alex believes that AI is a powerful tool that can be used to help people learn and grow. He is excited to see how AI can be used to help people learn new skills, improve their productivity, and even to help them with their jobs. However, he also believes in the importance of ethical use of AI, including protecting artists' rights and ensuring that AI is used in a way that is fair and transparent.",
  },
  {
    id: "portfolio",
    prompt: "How can I get a website like this one?",
    answer: "Alex is built this website using Next.js, Tailwind CSS, and TypeScript. If you are interested in getting a website like this, you should reach out to him and book a call on the Contact page! He has already helped numerous people build their websites for both personal and business purposes!",
  },
  
];