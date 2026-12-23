/**
 * What the browser may know about the curated bank: names only, never questions.
 * tests/quiz/bank.test.ts checks that this list matches src/constants/bank.
 */
export const TOPICS = [
  { slug: "databases", topic: "Database Systems", category: "Computer Science", blurb: "Normal forms, indexes, transactions and SQL", concepts: ["Normalization", "Indexing", "Transactions", "SQL queries"] },
  { slug: "ai", topic: "Artificial Intelligence", category: "Technology", blurb: "Learning paradigms, networks, evaluation and language models", concepts: ["Learning paradigms", "Neural networks", "Model evaluation", "Language models"] },
  { slug: "algorithms", topic: "Algorithms and Data Structures", category: "Computer Science", blurb: "Complexity, core structures, sorting and graphs", concepts: ["Complexity", "Data structures", "Sorting and searching", "Graphs"] },
  { slug: "web-security", topic: "Internet and Cybersecurity", category: "Technology", blurb: "Networks, the web, cryptography and common attacks", concepts: ["Networking", "Web fundamentals", "Cryptography", "Threats and defence"] },
  { slug: "physics", topic: "Physics", category: "Science", blurb: "Motion, energy, waves and electricity", concepts: ["Forces and motion", "Energy and heat", "Waves and light", "Electricity"] },
  { slug: "biology", topic: "Biology", category: "Science", blurb: "Cells, genetics, the human body and ecosystems", concepts: ["Cells", "Genetics", "Human body", "Ecology and evolution"] },
  { slug: "mathematics", topic: "Mathematics", category: "Mathematics", blurb: "Algebra, geometry, probability and calculus", concepts: ["Algebra", "Geometry", "Probability", "Calculus"] },
  { slug: "world-history", topic: "World History", category: "History", blurb: "Ancient civilizations to the Cold War", concepts: ["Ancient civilizations", "Revolutions", "World wars", "Cold War and independence"] },
  { slug: "world-geography", topic: "World Geography", category: "Geography", blurb: "Countries, landforms, climate and mapping", concepts: ["Countries and capitals", "Landforms and water", "Climate", "Maps and coordinates"] },
  { slug: "general-knowledge", topic: "General Knowledge", category: "General Knowledge", blurb: "Space, arts, inventions and everyday science", concepts: ["Space", "Arts and literature", "Inventions and discoveries", "Everyday science"] },
] as const;

export const bankTopicOf = (topic: string) => TOPICS.find((t) => t.topic === topic) ?? null;
