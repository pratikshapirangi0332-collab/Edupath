export interface JourneyLesson {
  id: string;
  title: string;
  topic: string;
  explanation: string;
  example: string;
  notes: string;
  practiceTask: string;
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  resources: { label: string; url: string }[];
}

export interface JourneyLevel {
  id: 'beginner' | 'intermediate' | 'advanced';
  number: 1 | 2 | 3;
  title: string;
  subtitle: string;
  badgeTitle: string;
  color: string;
  unlockRequirementText: string;
  lessons: JourneyLesson[];
}

export const JOURNEY_LEVELS: JourneyLevel[] = [
  {
    id: 'beginner',
    number: 1,
    title: 'Level 1 — Beginner',
    subtitle: 'Start from zero and build core programming confidence',
    badgeTitle: 'Foundation Builder',
    color: 'from-emerald-500 to-teal-500',
    unlockRequirementText: 'Unlocked for all students',
    lessons: [
      {
        id: 'j1-computers',
        title: 'Introduction to Computers & How Programs Run',
        topic: 'Introduction to computers',
        explanation: 'Computers execute step-by-step instructions stored in memory. The CPU fetches, decodes, and executes instructions while RAM holds active variables and SSD/disk persists files.',
        example: 'Source Code (main.py / main.c) -> Interpreter or Compiler -> Machine Instructions -> CPU -> Output',
        notes: 'Binary (0 and 1) is the native language of hardware. High-level languages like Python and C translate human-readable logic into machine instructions.',
        practiceTask: 'List 3 hardware components involved when you run a program and describe each in one sentence.',
        quiz: {
          question: 'Which component temporarily holds active program variables while code is running?',
          options: ['Hard Disk / SSD', 'RAM (Main Memory)', 'Power Supply', 'Monitor'],
          correctIndex: 1,
          explanation: 'RAM provides fast volatile memory for active processes and variables.',
        },
        resources: [],
      },
      {
        id: 'j1-fundamentals',
        title: 'Programming Fundamentals, Variables & Data Types',
        topic: 'Programming fundamentals, Variables and data types',
        explanation: 'A variable is a named container storing data in memory. Common types include integers (int), decimals (float), text (string), and truth values (boolean).',
        example: `age = 20          # int\ncgpa = 8.6        # float\nname = "Aarav"    # str\nis_enrolled = True # bool`,
        notes: 'Choose clear, descriptive variable names like `student_marks` instead of `x`.',
        practiceTask: 'Declare variables for your name, semester, branch, and CGPA, then print a formatted summary.',
        quiz: {
          question: 'Which data type best stores whether a student has passed an exam (True/False)?',
          options: ['Integer', 'Float', 'Boolean', 'Character'],
          correctIndex: 2,
          explanation: 'Boolean values represent binary truth states (`true` / `false`).',
        },
        resources: [
          { label: 'Python Official Tutorial', url: 'https://docs.python.org/3/tutorial/' },
        ],
      },
      {
        id: 'j1-operators-conditions',
        title: 'Operators & Conditional Statements',
        topic: 'Operators & Conditions',
        explanation: 'Operators perform arithmetic (+, -, *, /, %) and comparisons (==, !=, <, >). Conditionals (`if`, `elif`, `else`) let programs make decisions based on truth values.',
        example: `marks = 78\nif marks >= 75:\n    print("Distinction")\nelif marks >= 40:\n    print("Pass")\nelse:\n    print("Needs Improvement")`,
        notes: 'Remember: `=` assigns a value, while `==` compares two values.',
        practiceTask: 'Write a condition that checks if a number is divisible by both 3 and 5.',
        quiz: {
          question: 'What does `17 % 5` evaluate to?',
          options: ['3', '2', '3.4', '0'],
          correctIndex: 1,
          explanation: 'The modulo operator `%` returns the remainder of 17 divided by 5, which is 2.',
        },
        resources: [
          { label: 'MDN Operators Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Expressions_and_operators' },
        ],
      },
      {
        id: 'j1-loops-functions',
        title: 'Loops & Reusable Functions',
        topic: 'Loops & Functions',
        explanation: 'Loops (`for`, `while`) repeat actions without duplicating code. Functions group logic under a reusable name with parameters and a return value.',
        example: `def factorial(n):\n    ans = 1\n    for i in range(2, n + 1):\n        ans *= i\n    return ans\nprint(factorial(5)) # 120`,
        notes: 'Every `while` loop must update a condition variable so it eventually terminates.',
        practiceTask: 'Write a function `is_even(n)` and call it inside a loop for numbers 1 to 10.',
        quiz: {
          question: 'Which keyword sends a computed result back from a function to its caller?',
          options: ['break', 'print', 'return', 'exit'],
          correctIndex: 2,
          explanation: '`return` exits the function and hands the value back to the caller.',
        },
        resources: [
          { label: 'freeCodeCamp Python Course', url: 'https://www.youtube.com/watch?v=rfscVS0vtbw' },
        ],
      },
      {
        id: 'j1-arrays-strings',
        title: 'Basic Arrays, Strings, C & Python Foundations',
        topic: 'Basic arrays, Basic strings, C & Python fundamentals',
        explanation: 'Arrays/lists store ordered elements accessed by 0-based indices (`arr[0]`). Strings are sequences of characters supporting slicing, length checks, and traversal.',
        example: `// C array\nint nums[4] = {10, 20, 30, 40};\nprintf("%d\\n", nums[2]); // 30\n\n# Python string\ns = "EduPath"\nprint(s.lower(), len(s))`,
        notes: 'In C, strings end with a null character `\\0` and arrays have fixed size; in Python, lists resize dynamically.',
        practiceTask: 'Write a program to find the sum of elements in an array and count vowels in a string.',
        quiz: {
          question: 'What is the index of the first element in C, Java, Python, and JavaScript arrays?',
          options: ['1', '0', '-1', 'Depends on size'],
          correctIndex: 1,
          explanation: 'All four languages use 0-based indexing.',
        },
        resources: [
          { label: 'freeCodeCamp C Course', url: 'https://www.youtube.com/watch?v=KJgsSFOSQv0' },
        ],
      },
    ],
  },
  {
    id: 'intermediate',
    number: 2,
    title: 'Level 2 — Intermediate',
    subtitle: 'Master OOP, core data structures, DBMS, and web technologies',
    badgeTitle: 'Systems & DSA Builder',
    color: 'from-primary-600 to-indigo-500',
    unlockRequirementText: 'Complete at least 60% of Level 1 to unlock',
    lessons: [
      {
        id: 'j2-oop',
        title: 'C++, Java, Python & Object-Oriented Programming',
        topic: 'C/C++, Java, Python & OOP',
        explanation: 'OOP organizes code into Classes and Objects using four pillars: Encapsulation, Inheritance, Polymorphism, and Abstraction.',
        example: `class Student {\n  private String name;\n  public Student(String n) { this.name = n; }\n  public String getName() { return name; }\n}`,
        notes: 'Keep internal state `private` and expose safe methods (`public`) to preserve invariants.',
        practiceTask: 'Create a `Course` class with `title`, `credits`, and a method to display course info.',
        quiz: {
          question: 'Which OOP pillar allows a subclass to provide a specialized implementation of a parent method?',
          options: ['Encapsulation', 'Polymorphism (Overriding)', 'Compilation', 'Serialization'],
          correctIndex: 1,
          explanation: 'Method overriding enables runtime polymorphism.',
        },
        resources: [
          { label: 'Microsoft Learn C# / OOP', url: 'https://learn.microsoft.com/' },
        ],
      },
      {
        id: 'j2-search-sort-rec',
        title: 'Searching, Sorting & Recursion',
        topic: 'Searching, Sorting & Recursion',
        explanation: 'Binary search locates items in sorted arrays in O(log n). Merge Sort & QuickSort run in O(n log n) average time. Recursion solves problems by breaking them into smaller self-similar subproblems with a base case.',
        example: `int binSearch(int a[], int n, int target) {\n  int l = 0, r = n - 1;\n  while (l <= r) {\n    int m = l + (r - l) / 2;\n    if (a[m] == target) return m;\n    if (a[m] < target) l = m + 1; else r = m - 1;\n  }\n  return -1;\n}`,
        notes: 'Every recursive function requires a clear base case to avoid stack overflow.',
        practiceTask: 'Implement recursive Fibonacci with memoization and binary search in your preferred language.',
        quiz: {
          question: 'What condition is mandatory for Binary Search to work correctly?',
          options: ['Array has even length', 'Array is sorted', 'All elements are positive', 'Array uses recursion'],
          correctIndex: 1,
          explanation: 'Binary search relies on monotonic sorted order to discard half the range each step.',
        },
        resources: [
          { label: 'freeCodeCamp Algorithms', url: 'https://www.youtube.com/watch?v=8hly31xKli0' },
        ],
      },
      {
        id: 'j2-ds',
        title: 'Core Data Structures (Lists, Stacks, Queues, Trees)',
        topic: 'Data structures & Arrays/Strings',
        explanation: 'Stacks (LIFO) power function call stacks and undo features; Queues (FIFO) power task scheduling; Linked Lists support O(1) head insertion; Trees organize hierarchical data.',
        example: `# Monotonic / Balanced bracket check with a Python stack\nstack = []\nfor ch in "([])":\n    if ch in "([": stack.append(ch)\n    elif stack: stack.pop()`,
        notes: 'Choose the data structure based on the operations you need most often (lookup vs insert vs order).',
        practiceTask: 'Solve "Balanced Parentheses" and "Reverse a Linked List" in the EduPath Code Arena.',
        quiz: {
          question: 'Which structure follows FIFO (First-In, First-Out) ordering?',
          options: ['Stack', 'Queue', 'Binary Search Tree', 'Hash Set'],
          correctIndex: 1,
          explanation: 'Queues dequeue elements in the exact order they were enqueued.',
        },
        resources: [
          { label: 'Data Structures Course (freeCodeCamp)', url: 'https://www.youtube.com/watch?v=RBSGKlAvoiM' },
        ],
      },
      {
        id: 'j2-sql-web',
        title: 'SQL/DBMS, HTML/CSS/JavaScript & Mini-Projects',
        topic: 'SQL, DBMS, Web & Mini-Projects',
        explanation: 'Relational databases store structured records across normalized tables linked by foreign keys. HTML structures the web, CSS styles layouts, and JavaScript adds interactivity.',
        example: `SELECT c.title, COUNT(lp.lesson_id) AS completed\nFROM courses c\nLEFT JOIN lesson_progress lp ON c.id = lp.course_id\nGROUP BY c.id, c.title;`,
        notes: 'Combine SQL + REST APIs + React/HTML to build real full-stack mini-projects.',
        practiceTask: 'Design a 3-table schema (Students, Courses, Enrollments) and write a JOIN query.',
        quiz: {
          question: 'Which SQL constraint links a child row to a valid primary key in a parent table?',
          options: ['UNIQUE', 'CHECK', 'FOREIGN KEY', 'INDEX'],
          correctIndex: 2,
          explanation: 'A Foreign Key enforces referential integrity between related tables.',
        },
        resources: [
          { label: 'MDN Web Docs', url: 'https://developer.mozilla.org/' },
        ],
      },
    ],
  },
  {
    id: 'advanced',
    number: 3,
    title: 'Level 3 — Advanced / Professional',
    subtitle: 'Master graphs, DP, systems, Git workflows, and technical interviews',
    badgeTitle: 'Career-Ready Engineer',
    color: 'from-accent-600 to-purple-500',
    unlockRequirementText: 'Complete at least 60% of Level 2 to unlock',
    lessons: [
      {
        id: 'j3-adv-dsa',
        title: 'Advanced DSA, Graphs & Dynamic Programming',
        topic: 'Advanced DSA & Algorithms',
        explanation: 'Graph algorithms (BFS, DFS, Dijkstra) solve routing and dependency problems. Dynamic Programming (DP) optimizes overlapping subproblems by caching subproblem answers.',
        example: `// Climbing Stairs DP: ways[i] = ways[i-1] + ways[i-2]\nlet prev2 = 1, prev1 = 1;\nfor (let i = 2; i <= n; i++) [prev2, prev1] = [prev1, prev1 + prev2];`,
        notes: 'Identify state, recurrence relation, and base cases before coding a DP solution.',
        practiceTask: 'Solve "Climbing Stairs (DP)" and "Dijkstra’s Shortest Path" in Code Arena.',
        quiz: {
          question: 'Which algorithm computes shortest paths from a source in a graph with non-negative edge weights?',
          options: ['DFS', 'Dijkstra’s Algorithm', 'Kruskal’s Algorithm', 'Bubble Sort'],
          correctIndex: 1,
          explanation: 'Dijkstra uses a min-heap priority queue to compute single-source shortest paths.',
        },
        resources: [
          { label: 'Code Arena Graph & DP Problems', url: '/coding' },
        ],
      },
      {
        id: 'j3-systems',
        title: 'Operating Systems, Computer Networks & Full-Stack',
        topic: 'OS, Computer Networks & Full-Stack Development',
        explanation: 'Strong engineers understand processes vs threads, virtual memory paging, TCP/UDP, TLS/HTTPS, and how React frontends communicate securely with REST backends.',
        example: `Client Browser (HTTPS) -> CORS + JWT/Cookie Auth -> PHP/Node REST API -> Prepared SQL -> MySQL`,
        notes: 'Always validate inputs server-side, hash passwords with bcrypt/Argon2, and use prepared statements.',
        practiceTask: 'Take the "Operating Systems — Process & Memory" and "Computer Networks — Protocols" quizzes.',
        quiz: {
          question: 'Why are prepared SQL statements critical in backend web APIs?',
          options: ['They minify HTML', 'They prevent SQL Injection by separating query code from user data', 'They replace HTTPS', 'They increase CSS speed'],
          correctIndex: 1,
          explanation: 'Prepared statements bind parameters safely rather than interpolating raw strings.',
        },
        resources: [
          { label: 'Neso Academy OS', url: 'https://www.youtube.com/watch?v=vBURTt97EkA' },
        ],
      },
      {
        id: 'j3-git-interview',
        title: 'Software Engineering, Git/GitHub & Interview Prep',
        topic: 'Software engineering, Git/GitHub, Projects & Interviews',
        explanation: 'Production teams collaborate using Git feature branches, pull requests, automated builds, clean code reviews, and structured system/DSA communication during interviews.',
        example: `git checkout -b feat/certificate-pdf\ngit commit -m "feat: add verified course certificate download"\ngit push -u origin feat/certificate-pdf`,
        notes: 'In interviews, clarify constraints first, propose a brute-force baseline, then optimize time and space.',
        practiceTask: 'Complete one end-to-end project with README, clean Git history, and verified test runs.',
        quiz: {
          question: 'What should you do BEFORE writing code in a live technical interview?',
          options: ['Immediately type fast', 'Clarify constraints, edge cases, and agree on the approach', 'Skip complexity analysis', 'Memorize variable names'],
          correctIndex: 1,
          explanation: 'Clarifying edge cases and explaining your approach demonstrates structured engineering thinking.',
        },
        resources: [
          { label: 'freeCodeCamp Git & GitHub', url: 'https://www.youtube.com/watch?v=RGOj5yH7evk' },
        ],
      },
    ],
  },
];
