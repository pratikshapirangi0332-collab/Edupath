export interface VtuSubject {
  code: string;
  name: string;
  modules: string[];
  importantQuestions: string[];
  referenceBooks: string[];
}

type BranchCode = 'CSE' | 'ISE' | 'AIML' | 'ECE' | 'EEE' | 'ME' | 'CE' | 'OTHER';

const FIRST_YEAR_COMMON: Record<number, VtuSubject[]> = {
  1: [
    {
      code: '22MAT11',
      name: 'Mathematics-I for Engineering Stream',
      modules: ['Polar Curves & Curvature', 'Series Expansion & Partial Derivatives', 'Vector Calculus', 'Integral Calculus', 'Linear Algebra'],
      importantQuestions: ['Derive radius of curvature in polar form', 'Solve system of linear equations using Gauss-Jordan method'],
      referenceBooks: ['B.S. Grewal — Higher Engineering Mathematics', 'Erwin Kreyszig — Advanced Engineering Mathematics'],
    },
    {
      code: '22PHY12',
      name: 'Applied Physics for Engineering',
      modules: ['Oscillations & Waves', 'Quantum Mechanics', 'Lasers & Optical Fibers', 'Electrical Conductivity', 'Semiconductor Physics'],
      importantQuestions: ['Derive Schrödinger time-independent wave equation', 'Explain numerical aperture in step-index optical fibers'],
      referenceBooks: ['M.N. Avadhanulu — Engineering Physics'],
    },
    {
      code: '22POP13',
      name: 'Principles of Programming Using C',
      modules: ['C Basics & Operators', 'Branching & Looping', 'Arrays & Strings', 'User-Defined Functions', 'Pointers & Structures'],
      importantQuestions: ['Write a C program to perform matrix multiplication', 'Explain call by value vs call by reference with pointers'],
      referenceBooks: ['E. Balagurusamy — Programming in ANSI C', 'Kernighan & Ritchie — The C Programming Language'],
    },
  ],
  2: [
    {
      code: '22MAT21',
      name: 'Mathematics-II for Engineering Stream',
      modules: ['Vector Integration', 'Differential Equations', 'Laplace Transforms', 'Numerical Methods', 'Partial Differential Equations'],
      importantQuestions: ['State and verify Green’s theorem', 'Solve second-order linear ODE with constant coefficients'],
      referenceBooks: ['B.S. Grewal — Higher Engineering Mathematics'],
    },
    {
      code: '22CHE22',
      name: 'Applied Chemistry for Engineering',
      modules: ['Electrochemistry & Batteries', 'Corrosion Science', 'Polymers & Composites', 'Water Technology', 'Nanomaterials'],
      importantQuestions: ['Explain construction and working of Li-ion battery', 'Describe electrochemical theory of corrosion'],
      referenceBooks: ['P.C. Jain & Monica Jain — Engineering Chemistry'],
    },
    {
      code: '22ESC24',
      name: 'Introduction to Python / Web Programming',
      modules: ['Python Syntax & Flow', 'Lists, Tuples & Dictionaries', 'Functions & File Handling', 'HTML5 & CSS3 Basics', 'Mini Scripting'],
      importantQuestions: ['Compare lists, tuples, sets, and dictionaries in Python', 'Build a responsive HTML form with CSS Flexbox'],
      referenceBooks: ['Mark Lutz — Learning Python'],
    },
  ],
};

export const VTU_SUBJECTS_BY_BRANCH: Record<BranchCode, Record<number, VtuSubject[]>> = {
  CSE: {
    ...FIRST_YEAR_COMMON,
    3: [
      {
        code: 'BCS301',
        name: 'Mathematics for Computer Science',
        modules: ['Probability Distributions', 'Sampling & Hypothesis Testing', 'Markov Chains', 'ANOVA', 'Statistical Inference'],
        importantQuestions: ['Derive Poisson distribution as limiting case of Binomial', 'Test hypothesis using Student’s t-distribution'],
        referenceBooks: ['S.C. Gupta — Fundamentals of Mathematical Statistics'],
      },
      {
        code: 'BCS302',
        name: 'Digital Design & Computer Organization',
        modules: ['Boolean Algebra & K-Maps', 'Combinational & Sequential Circuits', 'CPU Architecture & Instruction Set', 'Memory Hierarchy', 'I/O & Pipelining'],
        importantQuestions: ['Simplify 4-variable Boolean function using K-map', 'Explain cache mapping techniques (Direct, Associative, Set-Associative)'],
        referenceBooks: ['Morris Mano — Digital Logic', 'Carl Hamacher — Computer Organization'],
      },
      {
        code: 'BCS304',
        name: 'Data Structures and Applications',
        modules: ['Arrays, Stacks & Queues', 'Linked Lists', 'Trees & BST', 'Graphs & Traversals', 'Hashing & Tries'],
        importantQuestions: ['Convert infix expression to postfix using stack', 'Implement AVL tree rotations (LL, RR, LR, RL)'],
        referenceBooks: ['Ellis Horowitz & Sartaj Sahni — Fundamentals of Data Structures'],
      },
    ],
    4: [
      {
        code: 'BCS401',
        name: 'Analysis & Design of Algorithms',
        modules: ['Asymptotic Analysis', 'Divide and Conquer', 'Greedy Method', 'Dynamic Programming', 'Backtracking & Branch and Bound'],
        importantQuestions: ['Solve 0/1 Knapsack using Dynamic Programming', 'Compare Dijkstra’s and Bellman-Ford shortest path algorithms'],
        referenceBooks: ['Anany Levitin — Introduction to the Design and Analysis of Algorithms'],
      },
      {
        code: 'BCS403',
        name: 'Database Management Systems',
        modules: ['ER Modeling & Relational Algebra', 'SQL Queries & Triggers', 'Normalization (1NF–BCNF)', 'Transaction Processing & ACID', 'Concurrency Control'],
        importantQuestions: ['Explain two-phase locking protocol (2PL)', 'Normalize a relation to BCNF with functional dependencies'],
        referenceBooks: ['Elmasri & Navathe — Fundamentals of Database Systems'],
      },
    ],
    5: [
      {
        code: 'BCS501',
        name: 'Software Engineering & Project Management',
        modules: ['SDLC & Agile Models', 'Requirements Engineering', 'System Modeling & UML', 'Testing Strategies', 'Project Estimation & Risk'],
        importantQuestions: ['Compare Waterfall, Spiral, and Scrum methodologies', 'Explain COCOMO cost estimation model'],
        referenceBooks: ['Ian Sommerville — Software Engineering'],
      },
      {
        code: 'BCS502',
        name: 'Computer Networks',
        modules: ['OSI & TCP/IP Reference', 'Data Link & MAC Protocols', 'Network Layer & Routing', 'Transport Layer (TCP/UDP)', 'Application Layer (DNS/HTTP)'],
        importantQuestions: ['Explain TCP 3-way handshake and congestion control', 'Compare distance-vector vs link-state routing'],
        referenceBooks: ['Forouzan — Data Communications & Networking', 'Tanenbaum — Computer Networks'],
      },
      {
        code: 'BCS503',
        name: 'Theory of Computation',
        modules: ['DFA & NFA', 'Regular Expressions & Pumping Lemma', 'Context-Free Grammars', 'Pushdown Automata', 'Turing Machines & Decidability'],
        importantQuestions: ['Convert NFA with epsilon transitions to DFA', 'Prove a language is not regular using Pumping Lemma'],
        referenceBooks: ['John Hopcroft & Jeffrey Ullman — Automata Theory'],
      },
    ],
    6: [
      {
        code: 'BCS601',
        name: 'Cloud Computing & Distributed Systems',
        modules: ['Virtualization & Hypervisors', 'Cloud Service Models', 'Cloud Storage & MapReduce', 'Containers & Orchestration', 'Cloud Security'],
        importantQuestions: ['Explain hypervisor Type-1 vs Type-2 architecture', 'Describe MapReduce execution flow'],
        referenceBooks: ['Rajkumar Buyya — Mastering Cloud Computing'],
      },
      {
        code: 'BCS602',
        name: 'Machine Learning',
        modules: ['Supervised Learning & Regression', 'Decision Trees & SVM', 'Bayesian Learning', 'Unsupervised Clustering', 'Neural Networks & Evaluation'],
        importantQuestions: ['Derive gradient descent update for linear regression', 'Explain bias-variance trade-off and cross-validation'],
        referenceBooks: ['Tom Mitchell — Machine Learning'],
      },
    ],
    7: [
      {
        code: 'BCS701',
        name: 'Internet of Things & Edge Systems',
        modules: ['IoT Architecture & Sensors', 'Communication Protocols (MQTT/CoAP)', 'Edge Analytics', 'Cloud Integration', 'IoT Security'],
        importantQuestions: ['Compare MQTT and HTTP for constrained IoT devices'],
        referenceBooks: ['Arshdeep Bahga — Internet of Things'],
      },
      {
        code: 'BCS785',
        name: 'Major Project Phase-I',
        modules: ['Problem Formulation', 'Literature Survey', 'System Design', 'Prototype Implementation'],
        importantQuestions: ['Prepare SRS, architecture diagram, and evaluation metrics'],
        referenceBooks: ['IEEE Software Engineering Standards'],
      },
    ],
    8: [
      {
        code: 'BCS801',
        name: 'Professional Elective / Technical Seminar',
        modules: ['Research Paper Analysis', 'System Benchmarks', 'Technical Presentation'],
        importantQuestions: ['Synthesize comparative performance results from peer-reviewed papers'],
        referenceBooks: ['IEEE / ACM Digital Library'],
      },
      {
        code: 'BCS885',
        name: 'Major Project Phase-II & Internship',
        modules: ['Full Implementation', 'Testing & Validation', 'Final Viva & Thesis'],
        importantQuestions: ['Demonstrate end-to-end test cases and deployment metrics'],
        referenceBooks: ['University Project Guidelines'],
      },
    ],
  },
  ISE: {
    ...FIRST_YEAR_COMMON,
    3: [
      { code: 'BIS302', name: 'Digital Design & Computer Organization', modules: ['Logic Gates', 'Combinational Design', 'Processor Organization', 'Memory'], importantQuestions: ['Design a 4-bit synchronous counter'], referenceBooks: ['Morris Mano'] },
      { code: 'BIS304', name: 'Data Structures and Applications', modules: ['Stacks', 'Queues', 'Linked Lists', 'Trees', 'Graphs'], importantQuestions: ['Implement circular queue using arrays'], referenceBooks: ['Horowitz & Sahni'] },
    ],
    4: [
      { code: 'BIS401', name: 'Analysis & Design of Algorithms', modules: ['Divide & Conquer', 'Greedy', 'Dynamic Programming', 'NP-Completeness'], importantQuestions: ['Trace Kruskal’s MST algorithm'], referenceBooks: ['Anany Levitin'] },
      { code: 'BIS403', name: 'Database Management Systems', modules: ['ER Model', 'SQL', 'Normalization', 'Transactions'], importantQuestions: ['Explain conflict serializability'], referenceBooks: ['Elmasri & Navathe'] },
    ],
    5: [
      { code: 'BIS501', name: 'Information Security & Cryptography', modules: ['Symmetric Ciphers', 'AES & RSA', 'Hash Functions', 'Network Security'], importantQuestions: ['Trace RSA key generation and encryption'], referenceBooks: ['William Stallings'] },
      { code: 'BIS502', name: 'Web Technologies & Full-Stack Dev', modules: ['HTML5/CSS3', 'JavaScript DOM', 'REST APIs', 'React & State'], importantQuestions: ['Explain RESTful HTTP methods and status codes'], referenceBooks: ['MDN Web Docs'] },
    ],
    6: [
      { code: 'BIS601', name: 'Software Testing & Quality Assurance', modules: ['Unit & Integration Testing', 'Black-Box & White-Box Testing', 'Automation'], importantQuestions: ['Compute cyclomatic complexity for control flow graph'], referenceBooks: ['Paul Jorgensen'] },
    ],
    7: [{ code: 'BIS701', name: 'Big Data Analytics', modules: ['HDFS', 'Spark', 'NoSQL Databases', 'Stream Processing'], importantQuestions: ['Compare Spark RDDs and DataFrames'], referenceBooks: ['Tom White'] }],
    8: [{ code: 'BIS885', name: 'Major Project & Internship', modules: ['Implementation', 'Testing', 'Documentation'], importantQuestions: ['Project viva preparation'], referenceBooks: ['University Guidelines'] }],
  },
  AIML: {
    ...FIRST_YEAR_COMMON,
    3: [{ code: 'BAI304', name: 'Data Structures & Python Algorithms', modules: ['Stacks & Queues', 'Trees', 'Graphs', 'Heaps'], importantQuestions: ['Compare BFS and DFS traversal'], referenceBooks: ['Goodrich & Tamassia'] }],
    4: [{ code: 'BAI402', name: 'Probability, Linear Algebra & Optimization', modules: ['Eigenvalues', 'SVD', 'Gradient Descent', 'Bayesian Inference'], importantQuestions: ['Derive SVD decomposition steps'], referenceBooks: ['Gilbert Strang'] }],
    5: [{ code: 'BAI501', name: 'Machine Learning & Pattern Recognition', modules: ['Regression', 'Classification', 'Ensemble Methods', 'Clustering'], importantQuestions: ['Explain Random Forest bagging vs boosting'], referenceBooks: ['Christopher Bishop'] }],
    6: [{ code: 'BAI601', name: 'Deep Learning & Neural Networks', modules: ['Backpropagation', 'CNNs', 'RNNs & LSTMs', 'Transformers'], importantQuestions: ['Explain vanishing gradient problem and residual connections'], referenceBooks: ['Ian Goodfellow'] }],
    7: [{ code: 'BAI701', name: 'Natural Language Processing & GenAI', modules: ['Tokenization', 'Word Embeddings', 'Attention Mechanism', 'RAG'], importantQuestions: ['Explain scaled dot-product self-attention'], referenceBooks: ['Jurafsky & Martin'] }],
    8: [{ code: 'BAI885', name: 'AI Capstone Project', modules: ['Dataset Curation', 'Model Evaluation', 'Deployment'], importantQuestions: ['Evaluate precision-recall trade-offs'], referenceBooks: ['ML Engineering Guides'] }],
  },
  ECE: {
    ...FIRST_YEAR_COMMON,
    3: [{ code: 'BEC302', name: 'Digital System Design using Verilog', modules: ['Combinational Verilog', 'Sequential Circuits', 'FSM Design'], importantQuestions: ['Write Verilog HDL for 4-bit shift register'], referenceBooks: ['Samir Palnitkar'] }],
    4: [{ code: 'BEC402', name: 'Signals, Systems & Microcontrollers', modules: ['LTI Systems', 'Fourier Transform', 'ARM Cortex Architecture'], importantQuestions: ['State and prove sampling theorem'], referenceBooks: ['Oppenheim & Willsky'] }],
    5: [{ code: 'BEC501', name: 'Digital Signal Processing', modules: ['DFT & FFT', 'FIR Filters', 'IIR Filters'], importantQuestions: ['Compute 8-point DIT-FFT'], referenceBooks: ['Proakis & Manolakis'] }],
    6: [{ code: 'BEC601', name: 'Embedded Systems & VLSI Design', modules: ['CMOS Inverter', 'RTOS Scheduling', 'SoC Interfacing'], importantQuestions: ['Explain CMOS static and dynamic power dissipation'], referenceBooks: ['Weste & Harris'] }],
    7: [{ code: 'BEC701', name: 'Wireless & Optical Communication', modules: ['5G MIMO', 'OFDM', 'Fiber Optics'], importantQuestions: ['Explain OFDM orthogonality and cyclic prefix'], referenceBooks: ['Andrea Goldsmith'] }],
    8: [{ code: 'BEC885', name: 'ECE Capstone Project', modules: ['Hardware/Firmware Prototype', 'Validation'], importantQuestions: ['Present signal integrity & power measurements'], referenceBooks: ['IEEE Standards'] }],
  },
  EEE: {
    ...FIRST_YEAR_COMMON,
    3: [{ code: 'BEE302', name: 'Electric Circuit Analysis', modules: ['Network Theorems', 'AC Transient Analysis', 'Two-Port Networks'], importantQuestions: ['State and prove Maximum Power Transfer theorem'], referenceBooks: ['Hayt & Kemmerly'] }],
    4: [{ code: 'BEE401', name: 'Transformers & DC Machines', modules: ['Transformer Equivalent Circuit', 'DC Generators', 'Speed Control'], importantQuestions: ['Derive EMF equation of a transformer'], referenceBooks: ['I.J. Nagrath & D.P. Kothari'] }],
    5: [{ code: 'BEE501', name: 'Power Electronics & Control Systems', modules: ['Thyristors & MOSFETs', 'Inverters', 'Bode & Nyquist Plots'], importantQuestions: ['Sketch Bode plot for given open-loop transfer function'], referenceBooks: ['M.H. Rashid'] }],
    6: [{ code: 'BEE601', name: 'Power Systems Analysis', modules: ['Load Flow Studies', 'Fault Analysis', 'Economic Dispatch'], importantQuestions: ['Explain Gauss-Seidel vs Newton-Raphson load flow'], referenceBooks: ['Hadi Saadat'] }],
    7: [{ code: 'BEE701', name: 'Renewable Energy & Smart Grids', modules: ['Solar PV MPPT', 'Wind Energy', 'Microgrids'], importantQuestions: ['Explain Perturb & Observe MPPT algorithm'], referenceBooks: ['B.H. Khan'] }],
    8: [{ code: 'BEE885', name: 'EEE Capstone Project', modules: ['Simulation & Hardware Testing'], importantQuestions: ['Demonstrate efficiency and protection'], referenceBooks: ['IEEE Power Standards'] }],
  },
  ME: {
    ...FIRST_YEAR_COMMON,
    3: [{ code: 'BME301', name: 'Engineering Thermodynamics', modules: ['First & Second Laws', 'Entropy', 'Gas Power Cycles'], importantQuestions: ['Compare Otto and Diesel cycles on P-V diagram'], referenceBooks: ['P.K. Nag'] }],
    4: [{ code: 'BME401', name: 'Fluid Mechanics & Kinematics', modules: ['Fluid Statics', 'Bernoulli Equation', 'Gear Trains'], importantQuestions: ['Derive Euler’s equation of motion along a streamline'], referenceBooks: ['R.K. Bansal'] }],
    5: [{ code: 'BME501', name: 'Design of Machine Elements', modules: ['Stress Concentration', 'Shafts & Couplings', 'Springs & Gears'], importantQuestions: ['Design a spur gear pair using Lewis equation'], referenceBooks: ['V.B. Bhandari'] }],
    6: [{ code: 'BME601', name: 'Heat Transfer & Finite Element Method', modules: ['Conduction', 'Convection', '1D/2D FEA'], importantQuestions: ['Derive 1D heat conduction equation with internal heat generation'], referenceBooks: ['J.P. Holman'] }],
    7: [{ code: 'BME701', name: 'Mechatronics & Robotics', modules: ['Actuators', 'PLC Ladder Logic', 'Forward/Inverse Kinematics'], importantQuestions: ['Derive DH parameters for a 2-link planar manipulator'], referenceBooks: ['John Craig'] }],
    8: [{ code: 'BME885', name: 'Mechanical Capstone Project', modules: ['CAD/CAM Fabrication', 'Testing'], importantQuestions: ['Present FEA factor-of-safety analysis'], referenceBooks: ['ASME Standards'] }],
  },
  CE: {
    ...FIRST_YEAR_COMMON,
    3: [{ code: 'BCV301', name: 'Strength of Materials', modules: ['Stress & Strain', 'Bending Moment & Shear Force', 'Torsion'], importantQuestions: ['Draw SFD and BMD for simply supported beam with UDL'], referenceBooks: ['S.S. Bhavikatti'] }],
    4: [{ code: 'BCV401', name: 'Structural Analysis & Surveying', modules: ['Arches & Cables', 'Slope Deflection', 'Total Station Surveying'], importantQuestions: ['Analyze continuous beam by moment distribution method'], referenceBooks: ['R.C. Hibbeler'] }],
    5: [{ code: 'BCV501', name: 'Design of RC Structural Elements', modules: ['Limit State Design', 'Beams & Slabs', 'Columns & Footings'], importantQuestions: ['Design a singly reinforced rectangular RC beam per IS 456'], referenceBooks: ['Pillai & Menon'] }],
    6: [{ code: 'BCV601', name: 'Geotechnical & Transportation Engineering', modules: ['Soil Classification', 'Shear Strength', 'Pavement Design'], importantQuestions: ['Explain Terzaghi’s 1D consolidation theory'], referenceBooks: ['B.C. Punmia'] }],
    7: [{ code: 'BCV701', name: 'Environmental & Water Resources Engineering', modules: ['Water Treatment', 'Wastewater Engineering', 'Hydrology'], importantQuestions: ['Design a rapid sand filter unit'], referenceBooks: ['S.K. Garg'] }],
    8: [{ code: 'BCV885', name: 'Civil Engineering Project', modules: ['Structural/Field Investigation', 'Report'], importantQuestions: ['Present IS code compliance checks'], referenceBooks: ['IS 456 / IRC Codes'] }],
  },
  OTHER: {
    ...FIRST_YEAR_COMMON,
    3: [{ code: 'BOT301', name: 'Engineering Mathematics-III & Core Foundations', modules: ['Fourier Series', 'Complex Variables', 'Core Fundamentals'], importantQuestions: ['Expand periodic function in Fourier series'], referenceBooks: ['B.S. Grewal'] }],
    4: [{ code: 'BOT401', name: 'Applied Numerical & Computational Methods', modules: ['Root Finding', 'Interpolation', 'Numerical Integration'], importantQuestions: ['Apply Simpson’s 1/3rd rule to approximate integral'], referenceBooks: ['S.S. Sastry'] }],
    5: [{ code: 'BOT501', name: 'Engineering Economics & Management', modules: ['Project Costing', 'Operations Research', 'Quality Management'], importantQuestions: ['Solve Linear Programming problem via Simplex'], referenceBooks: ['Taha — Operations Research'] }],
    6: [{ code: 'BOT601', name: 'Research Methodology & IPR', modules: ['Literature Review', 'Experimental Design', 'Patents & Copyrights'], importantQuestions: ['Explain patentability criteria (Novelty, Non-obviousness, Utility)'], referenceBooks: ['C.R. Kothari'] }],
    7: [{ code: 'BOT701', name: 'Open Elective & Interdisciplinary Systems', modules: ['Systems Engineering', 'Sustainability', 'Ethics'], importantQuestions: ['Evaluate system trade-offs using Pugh matrix'], referenceBooks: ['Engineering Design Texts'] }],
    8: [{ code: 'BOT885', name: 'Capstone Project & Internship', modules: ['Implementation', 'Validation', 'Viva'], importantQuestions: ['Prepare final technical report'], referenceBooks: ['University Guidelines'] }],
  },
};
