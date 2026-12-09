export interface LessonPracticeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  youtubeId: string;
  youtubeChannel: string;
  youtubeTitle: string;
  codeExample: {
    language: string;
    code: string;
  };
  resourceNotes: string;
  practiceQuestion: LessonPracticeQuestion;
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: CourseLesson[];
}

export interface CourseItem {
  id: string;
  title: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  rating: number;
  enrolled: number;
  duration: number;
  lessonsCount: number;
  instructor: string;
  color: string;
  description: string;
  introduction: string;
  objectives: string[];
  modules: CourseModule[];
  isTrending?: boolean;
  officialResourceUrl?: string;
}

import { TRENDING_EXTRA_COURSES } from './trendingCoursesExtra';

export const CORE_COURSES_DATA: CourseItem[] = [
  {
    id: 'python-beginners',
    title: 'Python for Beginners',
    category: 'Python Programming',
    level: 'beginner',
    rating: 4.8,
    enrolled: 1240,
    duration: 12,
    lessonsCount: 24,
    instructor: 'Mike Dane & EduPath Faculty',
    color: 'from-blue-600 to-cyan-500',
    description: 'Learn Python from scratch with hands-on projects, functions, OOP, files, and real-world examples.',
    introduction:
      'Designed specifically for first-year and pre-placement engineering students, this course takes you from installing Python and writing your first script to building modular, object-oriented programs and working with files and APIs.',
    objectives: [
      'Write clean, idiomatic Python scripts using variables, control flow, and loops',
      'Design reusable functions and understand scope, tuples, lists, and dictionaries',
      'Apply Object-Oriented Programming (classes, inheritance) to model real systems',
      'Read/write files safely and handle runtime exceptions cleanly',
    ],
    modules: [
      {
        id: 'py-m1',
        title: 'Module 1: Python Basics & Control Flow',
        lessons: [
          {
            id: 'py-l1',
            title: 'Variables, Data Types & Input/Output',
            description: 'Understand Python dynamic typing, strings, numbers, type casting, and interactive console I/O.',
            durationMinutes: 25,
            youtubeId: 'rfscVS0vtbw',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Learn Python - Full Course for Beginners [Tutorial]',
            codeExample: {
              language: 'python',
              code: `name = input("Enter student name: ")\nsemester = int(input("Semester: "))\ncgpa = 8.75\nprint(f"{name} (Sem {semester}) -> CGPA: {cgpa:.2f}")`,
            },
            resourceNotes: `# Python Basics Cheat Sheet\n- Use \`type(x)\` to inspect data types.\n- Strings are immutable sequences.\n- f-strings (\`f"{var}"\`) are the clearest way to format output.`,
            practiceQuestion: {
              question: 'What is the output of type(10 / 2) in Python 3?',
              options: ["<class 'int'>", "<class 'float'>", "<class 'str'>", "<class 'double'>"],
              correctIndex: 1,
              explanation: 'In Python 3, the single slash `/` performs true division and always returns a float.',
            },
          },
          {
            id: 'py-l2',
            title: 'Lists, Dictionaries & Iteration',
            description: 'Store collections efficiently with lists and key-value dictionaries, plus list comprehensions.',
            durationMinutes: 30,
            youtubeId: 'rfscVS0vtbw',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Learn Python - Full Course for Beginners [Tutorial]',
            codeExample: {
              language: 'python',
              code: `marks = [88, 92, 79, 95]\nsquares = [m * 2 for m in marks if m >= 85]\nstudent = {"usn": "1EP23CS001", "branch": "CSE"}\nprint(squares, student.get("branch"))`,
            },
            resourceNotes: `# Collections Quick Reference\n- \`list\`: ordered, mutable (\`.append()\`, \`.pop()\`).\n- \`dict\`: O(1) average lookup by key (\`.get(key, default)\`).`,
            practiceQuestion: {
              question: 'Which method safely returns None instead of raising KeyError if a dictionary key is missing?',
              options: ['dict.find(k)', 'dict.get(k)', 'dict.fetch(k)', 'dict[k]'],
              correctIndex: 1,
              explanation: 'dict.get(key) returns None (or a supplied default) if the key is absent.',
            },
          },
        ],
      },
      {
        id: 'py-m2',
        title: 'Module 2: Functions, OOP & Files',
        lessons: [
          {
            id: 'py-l3',
            title: 'Functions, Modules & Error Handling',
            description: 'Structure code with functions, default arguments, return values, and try/except blocks.',
            durationMinutes: 28,
            youtubeId: 'rfscVS0vtbw',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Learn Python - Full Course for Beginners [Tutorial]',
            codeExample: {
              language: 'python',
              code: `def safe_divide(a: float, b: float) -> float | None:\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None\n\nprint(safe_divide(10, 2), safe_divide(10, 0))`,
            },
            resourceNotes: `# Functions & Exceptions\n- Always catch specific exceptions like \`ZeroDivisionError\` or \`ValueError\`.`,
            practiceQuestion: {
              question: 'Which keyword defines a function in Python?',
              options: ['func', 'function', 'def', 'lambda'],
              correctIndex: 2,
              explanation: 'Python uses `def` to define named functions.',
            },
          },
          {
            id: 'py-l4',
            title: 'Object-Oriented Programming & File I/O',
            description: 'Model entities using classes, __init__, methods, and persist data with context managers (`with open`).',
            durationMinutes: 35,
            youtubeId: 'rfscVS0vtbw',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Learn Python - Full Course for Beginners [Tutorial]',
            codeExample: {
              language: 'python',
              code: `class Student:\n    def __init__(self, name: str, usn: str):\n        self.name = name\n        self.usn = usn\n\n    def summary(self) -> str:\n        return f"{self.name} ({self.usn})"\n\ns = Student("Priya", "1EP23CS012")\nprint(s.summary())`,
            },
            resourceNotes: `# OOP & Files\n- Always use \`with open("file.txt", "r") as f:\` so files close automatically.`,
            practiceQuestion: {
              question: 'What is the purpose of `__init__` in a Python class?',
              options: ['Destroys the object', 'Initializes object attributes on creation', 'Imports external modules', 'Makes attributes private'],
              correctIndex: 1,
              explanation: '`__init__` is the initializer method called automatically when creating a new instance.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'fullstack-web',
    title: 'Full-Stack Web Development',
    category: 'Full-Stack Web Development',
    level: 'intermediate',
    rating: 4.9,
    enrolled: 890,
    duration: 28,
    lessonsCount: 48,
    instructor: 'freeCodeCamp & Mosh Hamedani',
    color: 'from-emerald-600 to-teal-500',
    description: 'Master HTML, CSS, JavaScript, React, and Node.js + Express to build production-ready web apps.',
    introduction:
      'Build complete full-stack applications from responsive semantic HTML5/CSS3 layouts to interactive React single-page apps and RESTful Node.js & Express backends.',
    objectives: [
      'Craft accessible, responsive layouts using modern HTML5 and CSS3 Flexbox/Grid',
      'Build interactive client applications with modern JavaScript (ES6+) and React',
      'Create REST APIs with Node.js and Express with structured middleware',
      'Connect frontend UIs cleanly to backend endpoints with validation and error handling',
    ],
    modules: [
      {
        id: 'web-m1',
        title: 'Module 1: Modern Frontend Foundations',
        lessons: [
          {
            id: 'web-l1',
            title: 'HTML5 Semantic Layout & CSS3 Flexbox/Grid',
            description: 'Structure pages cleanly with semantic tags and build responsive multi-column layouts.',
            durationMinutes: 35,
            youtubeId: 'mU6anWqZJcc',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Learn HTML5 and CSS3 From Scratch - Full Course',
            codeExample: {
              language: 'html',
              code: `<section class="grid grid-cols-1 md:grid-cols-3 gap-6">\n  <article class="card">Course Module 1</article>\n  <article class="card">Course Module 2</article>\n  <article class="card">Course Module 3</article>\n</section>`,
            },
            resourceNotes: `# HTML5 & CSS3 Notes\n- Use \`<header>\`, \`<main>\`, \`<section>\`, \`<article>\` for accessibility and SEO.`,
            practiceQuestion: {
              question: 'Which CSS layout system is best suited for 2-dimensional (rows AND columns) grids?',
              options: ['Float', 'CSS Grid', 'Inline-block', 'Position absolute'],
              correctIndex: 1,
              explanation: 'CSS Grid is specifically built for two-dimensional row-and-column layouts.',
            },
          },
          {
            id: 'web-l2',
            title: 'React Components, State & Hooks',
            description: 'Build reusable React UI components and manage state with useState and useEffect.',
            durationMinutes: 40,
            youtubeId: 'Ke90Tje7VS0',
            youtubeChannel: 'Programming with Mosh',
            youtubeTitle: 'React JS - React Tutorial for Beginners',
            codeExample: {
              language: 'tsx',
              code: `import { useState } from 'react';\n\nexport function Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(c => c + 1)}>Count: {count}</button>;\n}`,
            },
            resourceNotes: `# React Essentials\n- Never mutate state directly; always pass a new value or updater callback to \`setState\`.`,
            practiceQuestion: {
              question: 'Why should lists rendered with `.map()` in React include a unique `key` prop?',
              options: ['For CSS styling', 'To help React identify changed/added/removed items efficiently', 'To enable TypeScript checking', 'To sort the array'],
              correctIndex: 1,
              explanation: 'Keys give elements stable identities across renders during React reconciliation.',
            },
          },
        ],
      },
      {
        id: 'web-m2',
        title: 'Module 2: Backend APIs with Node.js & Express',
        lessons: [
          {
            id: 'web-l3',
            title: 'REST APIs with Node.js & Express.js',
            description: 'Design routes, middleware, JSON validation, and HTTP status codes in Express.',
            durationMinutes: 45,
            youtubeId: 'Oe421EPjeBE',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Node.js and Express.js - Full Course',
            codeExample: {
              language: 'javascript',
              code: `const express = require('express');\nconst app = express();\napp.use(express.json());\n\napp.get('/api/courses', (req, res) => {\n  res.json({ success: true, data: [] });\n});`,
            },
            resourceNotes: `# Express REST Checklist\n- Use \`201 Created\` on POST creation, \`400\` on validation errors, \`401\` on missing auth.`,
            practiceQuestion: {
              question: 'Which HTTP status code represents a newly created resource?',
              options: ['200', '201', '301', '404'],
              correctIndex: 1,
              explanation: '201 Created indicates that a request succeeded and led to the creation of a resource.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'dsa-java',
    title: 'DSA with Java',
    category: 'Data Structures and Algorithms',
    level: 'intermediate',
    rating: 4.7,
    enrolled: 1560,
    duration: 20,
    lessonsCount: 36,
    instructor: 'William Fiset (freeCodeCamp)',
    color: 'from-indigo-600 to-purple-500',
    description: 'Master arrays, linked lists, stacks, queues, trees, graphs, and dynamic programming for interviews.',
    introduction:
      'Data Structures & Algorithms form the core of engineering technical interviews. Learn time/space complexity and implement every structure cleanly in Java.',
    objectives: [
      'Analyze algorithm complexity accurately using Big-O notation',
      'Implement dynamic arrays, linked lists, stacks, queues, and hash tables',
      'Traverse and balance Binary Search Trees and Priority Queues',
      'Solve graph traversal (BFS/DFS) and classic interview problems',
    ],
    modules: [
      {
        id: 'dsa-m1',
        title: 'Module 1: Complexity, Arrays & Linear Structures',
        lessons: [
          {
            id: 'dsa-l1',
            title: 'Big-O Complexity & Dynamic Arrays',
            description: 'Understand asymptotic time/space analysis and amortized O(1) array resizing.',
            durationMinutes: 35,
            youtubeId: 'RBSGKlAvoiM',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Data Structures Easy to Advanced Course - Full Tutorial from a Google Engineer',
            codeExample: {
              language: 'java',
              code: `public static int binarySearch(int[] arr, int target) {\n    int lo = 0, hi = arr.length - 1;\n    while (lo <= hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (arr[mid] == target) return mid;\n        if (arr[mid] < target) lo = mid + 1;\n        else hi = mid - 1;\n    }\n    return -1;\n}`,
            },
            resourceNotes: `# Big-O Quick Table\n- Binary Search: \`O(log n)\` time, \`O(1)\` space.\n- HashMap lookup: \`O(1)\` average, \`O(n)\` worst case.`,
            practiceQuestion: {
              question: 'Why do we write `mid = lo + (hi - lo) / 2` instead of `(lo + hi) / 2`?',
              options: ['Faster execution', 'Prevents integer overflow when lo + hi exceeds Integer.MAX_VALUE', 'Works on unsorted arrays', 'Avoids division by zero'],
              correctIndex: 1,
              explanation: '`lo + (hi - lo) / 2` avoids signed 32-bit integer overflow for large indices.',
            },
          },
          {
            id: 'dsa-l2',
            title: 'Stacks, Queues & Trees',
            description: 'Explore LIFO/FIFO behavior, recursion call stacks, and tree traversals (inorder, preorder, level-order).',
            durationMinutes: 40,
            youtubeId: '8hly31xKli0',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Algorithms and Data Structures Tutorial - Full Course for Beginners',
            codeExample: {
              language: 'java',
              code: `void inorder(TreeNode root) {\n    if (root == null) return;\n    inorder(root.left);\n    System.out.print(root.val + " ");\n    inorder(root.right);\n}`,
            },
            resourceNotes: `# Tree Traversals\n- Inorder traversal of a Binary Search Tree yields sorted values.`,
            practiceQuestion: {
              question: 'Which traversal of a Binary Search Tree produces elements in ascending sorted order?',
              options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
              correctIndex: 1,
              explanation: 'Inorder visits Left -> Root -> Right, yielding sorted ascending order in a BST.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'sql-database',
    title: 'SQL & Database Design',
    category: 'Database Management and SQL',
    level: 'beginner',
    rating: 4.8,
    enrolled: 720,
    duration: 10,
    lessonsCount: 20,
    instructor: 'freeCodeCamp Database Team',
    color: 'from-orange-500 to-amber-500',
    description: 'Learn relational database modeling, normalization, SQL queries, joins, indexing, and transactions.',
    introduction:
      'Master relational databases for both VTU DBMS examinations and real-world backend engineering interviews.',
    objectives: [
      'Design normalized ER schemas up to 3NF/BCNF',
      'Write fluent SELECT, GROUP BY, HAVING, and subquery statements',
      'Combine tables accurately using INNER, LEFT, RIGHT, and FULL OUTER JOINs',
      'Understand ACID properties and indexing trade-offs',
    ],
    modules: [
      {
        id: 'sql-m1',
        title: 'Module 1: SQL Queries, Aggregations & Joins',
        lessons: [
          {
            id: 'sql-l1',
            title: 'Schema Creation, CRUD & Joins',
            description: 'Create tables with primary/foreign keys and query multi-table relationships using JOINs.',
            durationMinutes: 35,
            youtubeId: 'HXV3zeQKqGY',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'SQL Tutorial - Full Database Course for Beginners',
            codeExample: {
              language: 'sql',
              code: `SELECT s.name, d.dept_name, COUNT(e.course_id) AS courses\nFROM students s\nINNER JOIN departments d ON s.dept_id = d.id\nLEFT JOIN enrollments e ON s.id = e.student_id\nGROUP BY s.id, s.name, d.dept_name\nHAVING COUNT(e.course_id) >= 1;`,
            },
            resourceNotes: `# SQL Clause Order\n1. FROM / JOIN\n2. WHERE (filters rows)\n3. GROUP BY\n4. HAVING (filters groups)\n5. SELECT -> ORDER BY -> LIMIT`,
            practiceQuestion: {
              question: 'Which clause filters grouped rows AFTER `GROUP BY` has been applied?',
              options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
              correctIndex: 1,
              explanation: '`WHERE` filters individual rows before grouping; `HAVING` filters groups after `GROUP BY`.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'ai-basics',
    title: 'Artificial Intelligence & Generative AI Basics',
    category: 'Artificial Intelligence and Generative AI',
    level: 'beginner',
    rating: 4.6,
    enrolled: 650,
    duration: 15,
    lessonsCount: 28,
    instructor: 'Programming with Mosh & Edureka',
    color: 'from-purple-600 to-violet-500',
    description: 'Introduction to AI concepts, supervised & unsupervised machine learning, and neural networks.',
    introduction:
      'A structured engineering introduction to AI and Machine Learning workflows using Python, scikit-learn concepts, and model evaluation.',
    objectives: [
      'Distinguish between AI, Machine Learning, and Deep Learning',
      'Prepare training and test datasets to avoid data leakage',
      'Train basic classification and regression models',
      'Evaluate models using accuracy, precision, recall, and F1-score',
    ],
    modules: [
      {
        id: 'ai-m1',
        title: 'Module 1: Machine Learning Foundations',
        lessons: [
          {
            id: 'ai-l1',
            title: 'Python ML Workflow & Decision Trees',
            description: 'Walk through loading datasets, splitting train/test sets, fitting a model, and measuring accuracy.',
            durationMinutes: 45,
            youtubeId: '7eh4d6sabA0',
            youtubeChannel: 'Programming with Mosh',
            youtubeTitle: 'Python Machine Learning Tutorial (Data Science)',
            codeExample: {
              language: 'python',
              code: `from sklearn.model_selection import train_test_split\nfrom sklearn.tree import DecisionTreeClassifier\n\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)\nmodel = DecisionTreeClassifier().fit(X_train, y_train)\nprint("Accuracy:", model.score(X_test, y_test))`,
            },
            resourceNotes: `# ML Basics\n- Always evaluate generalization on a held-out test set that the model never saw during training.`,
            practiceQuestion: {
              question: 'Why do we split data into training and testing sets?',
              options: ['To make the dataset smaller', 'To measure how well the model generalizes to unseen data', 'To remove missing values', 'To speed up CPU clock'],
              correctIndex: 1,
              explanation: 'Evaluating on unseen test data detects overfitting and measures real generalization.',
            },
          },
          {
            id: 'ai-l2',
            title: 'AI Search, Knowledge & Neural Networks Overview',
            description: 'Explore search algorithms, heuristics, and how perceptrons combine into deep neural networks.',
            durationMinutes: 40,
            youtubeId: 'JMUxmLyrhSk',
            youtubeChannel: 'edureka!',
            youtubeTitle: 'Artificial Intelligence Full Course | Artificial Intelligence Tutorial for Beginners | Edureka',
            codeExample: {
              language: 'python',
              code: `def perceptron(inputs, weights, bias):\n    total = sum(x * w for x, w in zip(inputs, weights)) + bias\n    return 1 if total >= 0 else 0`,
            },
            resourceNotes: `# Neural Networks\n- Activation functions (ReLU, Sigmoid) introduce non-linearity so networks can learn complex boundaries.`,
            practiceQuestion: {
              question: 'Which of the following is an unsupervised learning task?',
              options: ['Spam email classification', 'House price regression', 'Customer segmentation via K-Means clustering', 'Handwritten digit recognition'],
              correctIndex: 2,
              explanation: 'Clustering discovers patterns in unlabeled data, which is unsupervised learning.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'cybersecurity-fundamentals',
    title: 'Cybersecurity Fundamentals',
    category: 'Cybersecurity',
    level: 'beginner',
    rating: 4.5,
    enrolled: 430,
    duration: 8,
    lessonsCount: 16,
    instructor: 'freeCodeCamp Security Team',
    color: 'from-red-600 to-rose-500',
    description: 'Learn network security, OWASP top 10, encryption, password hashing, and defensive security fundamentals.',
    introduction:
      'Build a strong defensive security mindset by understanding common web vulnerabilities, cryptographic primitives, and network hardening.',
    objectives: [
      'Explain the CIA triad (Confidentiality, Integrity, Availability)',
      'Understand symmetric vs asymmetric encryption and cryptographic hashing',
      'Identify and prevent SQL Injection, XSS, and CSRF vulnerabilities',
      'Apply least-privilege and secure credential handling practices',
    ],
    modules: [
      {
        id: 'sec-m1',
        title: 'Module 1: Security Foundations & Network Defense',
        lessons: [
          {
            id: 'sec-l1',
            title: 'Network Security, Recon & OWASP Basics',
            description: 'Explore TCP/IP attack surfaces, TLS encryption, and how to secure web applications.',
            durationMinutes: 45,
            youtubeId: '3Kq1MIfTWCE',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Full Ethical Hacking Course - Network Penetration Testing for Beginners (2019)',
            codeExample: {
              language: 'javascript',
              code: `// Safe parameterized query prevents SQL Injection\nconst result = await db.query(\n  'SELECT id, name FROM users WHERE email = $1',\n  [userInputEmail]\n);`,
            },
            resourceNotes: `# Defensive Security Rules\n- Never store plaintext passwords; use salted adaptive hashing (bcrypt/Argon2).\n- Always use parameterized queries.`,
            practiceQuestion: {
              question: 'What is the most effective defense against SQL Injection?',
              options: ['Hiding the database port', 'Parameterized queries / prepared statements', 'Client-side JavaScript validation only', 'Base64 encoding inputs'],
              correctIndex: 1,
              explanation: 'Parameterized queries separate SQL structure from untrusted data parameters.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'java-programming',
    title: 'Java Programming',
    category: 'Java Development',
    level: 'beginner',
    rating: 4.7,
    enrolled: 980,
    duration: 18,
    lessonsCount: 32,
    instructor: 'Programming with Mosh & Telusko',
    color: 'from-teal-600 to-cyan-500',
    description: 'Start Java from scratch — JVM architecture, OOP pillars, collections, exception handling, and streams.',
    introduction:
      'Master core Java for university exams, backend development with Spring, and coding interviews.',
    objectives: [
      'Understand JVM, JRE, JDK, and strongly typed Java syntax',
      'Master the 4 pillars of OOP: Encapsulation, Inheritance, Polymorphism, Abstraction',
      'Use Java Collections (ArrayList, HashMap, HashSet) effectively',
      'Handle checked and unchecked exceptions cleanly',
    ],
    modules: [
      {
        id: 'java-m1',
        title: 'Module 1: Core Java & OOP',
        lessons: [
          {
            id: 'java-l1',
            title: 'Java Syntax, Types & Control Flow',
            description: 'Set up Java, write your first class, and master primitives, arrays, and loops.',
            durationMinutes: 40,
            youtubeId: 'eIrMbAQSU34',
            youtubeChannel: 'Programming with Mosh',
            youtubeTitle: 'Java Full Course for Beginners',
            codeExample: {
              language: 'java',
              code: `public class Main {\n    public static void main(String[] args) {\n        int[] scores = {85, 90, 78};\n        int sum = 0;\n        for (int s : scores) sum += s;\n        System.out.println("Average: " + (sum / (double) scores.length));\n    }\n}`,
            },
            resourceNotes: `# Java Fundamentals\n- Primitive types (\`int\`, \`double\`, \`boolean\`) live on the stack/inline; Objects live on the heap.`,
            practiceQuestion: {
              question: 'Which component executes compiled Java bytecode (.class files)?',
              options: ['javac', 'JVM (Java Virtual Machine)', 'Javadoc', 'Maven'],
              correctIndex: 1,
              explanation: 'The JVM interprets and JIT-compiles Java bytecode across platforms.',
            },
          },
          {
            id: 'java-l2',
            title: 'Object-Oriented Programming & Collections',
            description: 'Implement interfaces, abstract classes, method overriding, and ArrayList/HashMap.',
            durationMinutes: 45,
            youtubeId: 'BGTx91t8q50',
            youtubeChannel: 'Telusko',
            youtubeTitle: 'Java Tutorial for Beginners',
            codeExample: {
              language: 'java',
              code: `interface Payable { double computePay(); }\nclass Intern implements Payable {\n    public double computePay() { return 15000.0; }\n}`,
            },
            resourceNotes: `# Java OOP\n- Favor interfaces for defining behavioral contracts.`,
            practiceQuestion: {
              question: 'Which keyword prevents a Java class from being subclassed?',
              options: ['static', 'private', 'final', 'abstract'],
              correctIndex: 2,
              explanation: 'Declaring a class `final` prevents any other class from extending it.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'cloud-essentials',
    title: 'Cloud Computing Essentials',
    category: 'Cloud Computing',
    level: 'intermediate',
    rating: 4.6,
    enrolled: 380,
    duration: 12,
    lessonsCount: 22,
    instructor: 'freeCodeCamp Cloud Team',
    color: 'from-sky-600 to-blue-500',
    description: 'Learn cloud architecture, IAM, compute, storage, networking, and AWS/GCP/Azure core services.',
    introduction:
      'Understand how modern software runs in the cloud—covering IaaS/PaaS/SaaS, virtual networking, object storage, serverless compute, and cost governance.',
    objectives: [
      'Compare IaaS, PaaS, and SaaS deployment models',
      'Configure least-privilege IAM roles and security groups',
      'Deploy static sites and containerized services in the cloud',
      'Understand cloud pricing, auto-scaling, and high availability zones',
    ],
    modules: [
      {
        id: 'cloud-m1',
        title: 'Module 1: Cloud Foundations & Core Services',
        lessons: [
          {
            id: 'cloud-l1',
            title: 'Cloud Architecture, IAM, Compute & Storage',
            description: 'Explore global regions, Availability Zones, VPCs, object storage, and compute instances.',
            durationMinutes: 50,
            youtubeId: 'SOTamWNgDKc',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'AWS Certified Cloud Practitioner Certification Course (CLF-C01) - Pass the Exam!',
            codeExample: {
              language: 'yaml',
              code: `# Sample cloud deployment manifest concept\nservice: edupath-api\nruntime: nodejs20\nscaling:\n  minInstances: 1\n  maxInstances: 5`,
            },
            resourceNotes: `# Cloud Principles\n- Design for failure: distribute across multiple Availability Zones.`,
            practiceQuestion: {
              question: 'Which cloud service model gives you managed runtime deployment without managing the underlying OS?',
              options: ['IaaS', 'PaaS', 'On-Premises', 'Bare Metal'],
              correctIndex: 1,
              explanation: 'Platform as a Service (PaaS) manages OS, runtime, and scaling while you deploy application code.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'git-github',
    title: 'Git & GitHub for Students',
    category: 'DevOps and GitHub',
    level: 'beginner',
    rating: 4.9,
    enrolled: 2100,
    duration: 5,
    lessonsCount: 12,
    instructor: 'Gwen Faraday (freeCodeCamp)',
    color: 'from-slate-700 to-slate-600',
    description: 'Version control mastery — commits, branching, merging, resolving conflicts, and GitHub pull requests.',
    introduction:
      'Every software team collaborates with Git. Learn how to track changes safely, collaborate on mini projects, and avoid losing code.',
    objectives: [
      'Initialize repositories, stage files, and write meaningful commit messages',
      'Create feature branches and merge pull requests cleanly',
      'Resolve merge conflicts confidently',
      'Collaborate with remote repositories on GitHub',
    ],
    modules: [
      {
        id: 'git-m1',
        title: 'Module 1: Git Workflows & GitHub Collaboration',
        lessons: [
          {
            id: 'git-l1',
            title: 'Git Basics, Branching & Pull Requests',
            description: 'Master init, clone, status, add, commit, branch, checkout/switch, push, and pull.',
            durationMinutes: 35,
            youtubeId: 'RGOj5yH7evk',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Git and GitHub for Beginners - Crash Course',
            codeExample: {
              language: 'bash',
              code: `git checkout -b feat/quiz-timer\ngit add .\ngit commit -m "feat: add countdown timer to quiz player"\ngit push -u origin feat/quiz-timer`,
            },
            resourceNotes: `# Essential Git Commands\n- \`git status\` before every commit.\n- Never commit \`.env\` or secret keys; list them in \`.gitignore\`.`,
            practiceQuestion: {
              question: 'Which command creates AND switches to a new branch named `feature-ui`?',
              options: ['git branch feature-ui', 'git checkout -b feature-ui', 'git merge feature-ui', 'git commit -b feature-ui'],
              correctIndex: 1,
              explanation: '`git checkout -b <name>` (or `git switch -c <name>`) creates the branch and checks it out.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'aptitude-reasoning',
    title: 'Aptitude & Logical Reasoning',
    category: 'Aptitude & Communication',
    level: 'beginner',
    rating: 4.5,
    enrolled: 1800,
    duration: 10,
    lessonsCount: 30,
    instructor: 'EduPath Placement Cell',
    color: 'from-amber-500 to-orange-500',
    description: 'Ace campus placement tests with quantitative aptitude, probability, logical puzzles, and verbal skills.',
    introduction:
      'Most campus recruitment drives begin with an aptitude & logical screening round. Master speed techniques for percentages, time-work, permutations, and data interpretation.',
    objectives: [
      'Solve time, speed, distance, and work problems rapidly',
      'Apply percentage, profit-loss, and ratio shortcuts accurately',
      'Master permutations, combinations, and probability',
      'Analyze logical puzzles and syllogisms under timed pressure',
    ],
    modules: [
      {
        id: 'apt-m1',
        title: 'Module 1: Quantitative & Analytical Foundations',
        lessons: [
          {
            id: 'apt-l1',
            title: 'Problem Solving & Algorithmic Thinking',
            description: 'Build structured quantitative reasoning and breakdown habits for aptitude and coding rounds.',
            durationMinutes: 30,
            youtubeId: 'zOjov-2OZ0E',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Introduction to Programming and Computer Science - Full Course',
            codeExample: {
              language: 'text',
              code: `Formula Quick Check:\n- Speed = Distance / Time\n- If A finishes work in x days & B in y days:\n  Together = (x * y) / (x + y) days`,
            },
            resourceNotes: `# Aptitude Shortcuts\n- Memorize fraction-to-percentage equivalents (1/8 = 12.5%, 1/6 = 16.67%).`,
            practiceQuestion: {
              question: 'A alone can finish a task in 10 days, and B alone in 15 days. Working together, how many days will they take?',
              options: ['5 days', '6 days', '8 days', '12.5 days'],
              correctIndex: 1,
              explanation: '(10 × 15) / (10 + 15) = 150 / 25 = 6 days.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'c-fundamentals',
    title: 'C Programming Fundamentals',
    category: 'C Programming',
    level: 'beginner',
    rating: 4.7,
    enrolled: 1350,
    duration: 12,
    lessonsCount: 26,
    instructor: 'Mike Dane & Apna College',
    color: 'from-cyan-600 to-teal-500',
    description: 'Master C programming — pointers, arrays, strings, structures, recursion, and dynamic memory allocation.',
    introduction:
      'Build rock-solid memory and systems programming fundamentals in C, covering 1st-year engineering syllabus and systems interviews.',
    objectives: [
      'Write modular C programs using functions and header files',
      'Understand memory addresses, pointers, and pointer arithmetic',
      'Use structures, arrays, and null-terminated strings safely',
      'Allocate and free heap memory with malloc, calloc, and free',
    ],
    modules: [
      {
        id: 'c-m1',
        title: 'Module 1: C Syntax, Pointers & Memory',
        lessons: [
          {
            id: 'c-l1',
            title: 'Variables, Loops & Pointers in C',
            description: 'Understand compilation, format specifiers, arrays, and pointer dereferencing.',
            durationMinutes: 45,
            youtubeId: 'KJgsSFOSQv0',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'C Programming Tutorial for Beginners',
            codeExample: {
              language: 'c',
              code: `#include <stdio.h>\n\nvoid swap(int *a, int *b) {\n    int tmp = *a;\n    *a = *b;\n    *b = tmp;\n}\n\nint main() {\n    int x = 5, y = 10;\n    swap(&x, &y);\n    printf("%d %d\\n", x, y);\n    return 0;\n}`,
            },
            resourceNotes: `# C Memory Checklist\n- Always pair \`malloc()\` with \`free()\` and check for \`NULL\`.`,
            practiceQuestion: {
              question: 'What does the `&` operator return when placed before a variable `x` in C?',
              options: ['The value stored in x', 'The memory address of x', 'Bitwise inversion of x', 'Size of x in bytes'],
              correctIndex: 1,
              explanation: '`&x` is the address-of operator, returning a pointer to `x`.',
            },
          },
          {
            id: 'c-l2',
            title: 'Structures & File Handling in C',
            description: 'Group heterogeneous data using struct and persist records to files.',
            durationMinutes: 40,
            youtubeId: 'irqbmMNs2Bo',
            youtubeChannel: 'Apna College',
            youtubeTitle: 'C Language Tutorial for Beginners (with Notes & Practice Questions)',
            codeExample: {
              language: 'c',
              code: `struct Student {\n    char name[40];\n    int sem;\n    float cgpa;\n};`,
            },
            resourceNotes: `# C Strings\n- C strings end with the null terminator \`'\\0'\`. Allocate \`length + 1\` bytes.`,
            practiceQuestion: {
              question: 'Which header file declares `malloc()` and `free()` in C?',
              options: ['<stdio.h>', '<stdlib.h>', '<string.h>', '<math.h>'],
              correctIndex: 1,
              explanation: 'Dynamic memory functions `malloc`, `calloc`, `realloc`, and `free` are in `<stdlib.h>`.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'interview-prep',
    title: 'Interview Preparation Kit',
    category: 'Computer Networks',
    level: 'intermediate',
    rating: 4.8,
    enrolled: 3200,
    duration: 20,
    lessonsCount: 50,
    instructor: 'Neso Academy & freeCodeCamp',
    color: 'from-pink-600 to-rose-500',
    description: 'Complete technical interview prep — OS, Computer Networks, DBMS, Backend architecture, and coding rounds.',
    introduction:
      'Prepare holistically for product and service company technical interviews by combining CS core subjects (OS, CN) with backend system clarity.',
    objectives: [
      'Explain OS process scheduling, deadlocks, and virtual memory confidently',
      'Walk through OSI/TCP-IP layers, DNS, HTTP/HTTPS, and TLS handshakes',
      'Design clean REST APIs and relational schemas under interview time limits',
      'Communicate trade-offs clearly during technical & HR rounds',
    ],
    modules: [
      {
        id: 'int-m1',
        title: 'Module 1: Core CS & System Fundamentals',
        lessons: [
          {
            id: 'int-l1',
            title: 'Operating Systems & Process Management',
            description: 'Understand processes vs threads, context switching, scheduling, and synchronization.',
            durationMinutes: 35,
            youtubeId: 'vBURTt97EkA',
            youtubeChannel: 'Neso Academy',
            youtubeTitle: 'Introduction to Operating Systems',
            codeExample: {
              language: 'text',
              code: `Process vs Thread:\n- Process: Isolated virtual address space, heavier context switch.\n- Thread: Shares heap & code with sibling threads, lightweight switch.`,
            },
            resourceNotes: `# OS Interview Must-Knows\n- Deadlock 4 Coffman conditions: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait.`,
            practiceQuestion: {
              question: 'Which condition is NOT one of Coffman’s four necessary conditions for deadlock?',
              options: ['Mutual Exclusion', 'Circular Wait', 'Preemptive Scheduling', 'Hold and Wait'],
              correctIndex: 2,
              explanation: 'The condition is *No Preemption*, not Preemptive Scheduling.',
            },
          },
          {
            id: 'int-l2',
            title: 'Computer Networks & Backend Architecture',
            description: 'Trace what happens when you type a URL: DNS, TCP 3-way handshake, TLS, and HTTP routing.',
            durationMinutes: 45,
            youtubeId: 'qiQR5rTSshw',
            youtubeChannel: 'freeCodeCamp.org',
            youtubeTitle: 'Computer Networking Course - Network Engineering [CompTIA Network+ Exam Prep]',
            codeExample: {
              language: 'text',
              code: `TCP 3-Way Handshake:\n1. Client -> SYN -> Server\n2. Server -> SYN-ACK -> Client\n3. Client -> ACK -> Server`,
            },
            resourceNotes: `# Networking Cheat Sheet\n- HTTP: 80, HTTPS: 443, SSH: 22, DNS: 53.`,
            practiceQuestion: {
              question: 'Which transport layer protocol provides reliable, ordered byte-stream delivery?',
              options: ['UDP', 'TCP', 'ICMP', 'ARP'],
              correctIndex: 1,
              explanation: 'TCP guarantees reliable, ordered delivery via sequence numbers, ACKs, and retransmission.',
            },
          },
        ],
      },
    ],
  },
];

export const COURSES_DATA: CourseItem[] = [...CORE_COURSES_DATA, ...TRENDING_EXTRA_COURSES];
