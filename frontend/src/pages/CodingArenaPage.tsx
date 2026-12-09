import { useState, useEffect, useMemo } from 'react';
import {
  Code2, Play, Send, RotateCcw, CheckCircle2, AlertTriangle,
  Terminal, ListChecks, Filter, ChevronRight, Lightbulb, BookOpen
} from 'lucide-react';
import {
  CODING_PROBLEMS,
  LEARNING_TRACKS,
  type CodingLanguage,
  type CodingProblem,
  type ProblemLevel,
} from '../data/codingProblemsData';
import { useLearning } from '../contexts/LearningContext';
import { Badge, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { phpApi } from '../lib/api';
import toast from 'react-hot-toast';

const LANGUAGE_LABELS: Record<CodingLanguage, string> = {
  c: 'C (GCC)',
  cpp: 'C++ (G++)',
  java: 'Java (OpenJDK)',
  python: 'Python 3',
  javascript: 'JavaScript',
};

const diffBadge: Record<string, 'success' | 'warning' | 'danger'> = {
  easy: 'success',
  medium: 'warning',
  hard: 'danger',
};

// Isolated sandboxed execution for JavaScript only via Web Worker with timeout (no DOM/storage/network)
function runJavaScriptInSandbox(sourceCode: string, stdin: string): Promise<{ status: string; output: string; error?: string }> {
  return new Promise((resolve) => {
    const workerCode = `
      self.onmessage = function(e) {
        const { code, stdin } = e.data;
        try {
          const logs = [];
          const console = { log: (...args) => logs.push(args.map(String).join(' ')) };
          const fn = new Function('console', code + '; if (typeof solve === "function") { return solve(' + JSON.stringify(stdin) + '); } return "";');
          const result = fn(console);
          const out = logs.length ? logs.join('\\n') : (result === undefined || result === null ? '' : String(result));
          self.postMessage({ ok: true, output: out.trim() });
        } catch (err) {
          self.postMessage({ ok: false, error: err && err.message ? err.message : String(err) });
        }
      };
    `;
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    const worker = new Worker(workerUrl);

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      resolve({ status: 'Time Limit Exceeded', output: '', error: 'Execution exceeded 2000ms limit.' });
    }, 2000);

    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      if (e.data.ok) {
        resolve({ status: 'Finished', output: e.data.output });
      } else {
        resolve({ status: 'Runtime Error', output: '', error: e.data.error });
      }
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
      resolve({ status: 'Compilation Error', output: '', error: err.message });
    };

    worker.postMessage({ code: sourceCode, stdin });
  });
}

export default function CodingArenaPage() {
  const { progress, recordCodingSubmission } = useLearning();

  const [selectedLevel, setSelectedLevel] = useState<'all' | ProblemLevel>('all');
  const [selectedDiff, setSelectedDiff] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(CODING_PROBLEMS[0].id);
  const [language, setLanguage] = useState<CodingLanguage>('python');
  const [codeByKey, setCodeByKey] = useState<Record<string, string>>({});
  const [customInput, setCustomInput] = useState<string>(CODING_PROBLEMS[0].examples[0]?.input || '');
  const [running, setRunning] = useState(false);
  const [judge0Configured, setJudge0Configured] = useState<boolean | null>(null);
  const [consoleResult, setConsoleResult] = useState<{
    status: string;
    message?: string;
    stdout?: string;
    stderr?: string;
    isDemo?: boolean;
    cases?: { caseIndex: number; input: string; expectedOutput: string; actualOutput: string; status: string }[];
  } | null>(null);

  const [showHint, setShowHint] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);

  useEffect(() => {
    phpApi
      .get('/code/status')
      .then((res) => setJudge0Configured(Boolean(res.data?.data?.judge0Configured)))
      .catch(() => setJudge0Configured(false));
  }, []);

  const filteredProblems = useMemo(() => {
    return CODING_PROBLEMS.filter((p) => {
      const mLevel = selectedLevel === 'all' || p.level === selectedLevel;
      const mDiff = selectedDiff === 'all' || p.difficulty === selectedDiff;
      return mLevel && mDiff;
    });
  }, [selectedLevel, selectedDiff]);

  const problem: CodingProblem =
    CODING_PROBLEMS.find((p) => p.id === selectedProblemId) || CODING_PROBLEMS[0];

  const editorKey = `${problem.id}::${language}`;
  const currentCode =
    codeByKey[editorKey] !== undefined ? codeByKey[editorKey] : problem.starterCode[language];

  const handleSelectProblem = (p: CodingProblem) => {
    setSelectedProblemId(p.id);
    setCustomInput(p.examples[0]?.input || '');
    setConsoleResult(null);
    setShowHint(false);
    setShowExplanation(false);
  };

  const handleLanguageChange = (lang: CodingLanguage) => {
    setLanguage(lang);
    setConsoleResult(null);
  };

  const handleResetCode = () => {
    setCodeByKey((prev) => {
      const next = { ...prev };
      delete next[editorKey];
      return next;
    });
    setConsoleResult(null);
    toast.success('Reset to starter template');
  };

  const executeCode = async (isSubmit: boolean) => {
    if (!currentCode.trim()) {
      toast.error('Please write some code first.');
      return;
    }

    setRunning(true);
    setConsoleResult(null);

    try {
      // 1. Try PHP backend Judge0 integration first
      if (judge0Configured) {
        const res = await phpApi.post('/code/execute', {
          challengeId: problem.id,
          language,
          sourceCode: currentCode,
          stdin: isSubmit ? undefined : customInput,
          testCases: isSubmit ? problem.testCases : undefined,
        });
        const data = res.data.data;
        if (data.configured) {
          setConsoleResult({
            status: data.status,
            stdout: data.stdout,
            stderr: data.stderr || data.compileOutput,
            cases: data.results,
            isDemo: false,
          });
          if (isSubmit) {
            recordCodingSubmission({
              problemId: problem.id,
              problemTitle: problem.title,
              difficulty: problem.difficulty,
              topic: problem.topic,
              language,
              status: data.status,
              isDemo: false,
            });
            if (data.status === 'Accepted') toast.success('Accepted! All test cases passed.');
            else toast.error(data.status);
          }
          return;
        }
      }

      // 2. Judge0 not configured -> Safe Demo Mode (never execute untrusted C/C++/Java/Python on app server)
      if (language === 'javascript') {
        if (isSubmit) {
          const cases = [];
          let overall = 'Accepted';
          for (let i = 0; i < problem.testCases.length; i++) {
            const tc = problem.testCases[i];
            const res = await runJavaScriptInSandbox(currentCode, tc.input);
            let caseStatus = res.status;
            if (res.status === 'Finished') {
              caseStatus = res.output.trim() === tc.expectedOutput.trim() ? 'Accepted' : 'Wrong Answer';
            }
            if (caseStatus !== 'Accepted' && overall === 'Accepted') overall = caseStatus;
            cases.push({
              caseIndex: i + 1,
              input: tc.input,
              expectedOutput: tc.expectedOutput,
              actualOutput: res.error ? res.error : res.output,
              status: caseStatus,
            });
          }
          setConsoleResult({
            status: overall,
            isDemo: true,
            message: 'Executed in Safe Browser JS Web-Worker Sandbox (Judge0 backend not configured).',
            cases,
          });
          recordCodingSubmission({
            problemId: problem.id,
            problemTitle: problem.title,
            difficulty: problem.difficulty,
            topic: problem.topic,
            language,
            status: overall,
            isDemo: true,
          });
          if (overall === 'Accepted') toast.success('Accepted in JS Sandbox!');
          else toast.error(overall);
        } else {
          const res = await runJavaScriptInSandbox(currentCode, customInput);
          setConsoleResult({
            status: res.status === 'Finished' ? 'Executed (JS Sandbox)' : res.status,
            stdout: res.output,
            stderr: res.error,
            isDemo: true,
            message: 'Executed in Safe Browser JS Web-Worker Sandbox.',
          });
        }
      } else {
        setConsoleResult({
          status: 'Temporarily Unavailable',
          isDemo: false,
          message: 'Online code execution is temporarily unavailable. Please try again later.',
        });
        toast.error('Online code execution is temporarily unavailable.');
      }
    } catch (err: any) {
      setConsoleResult({
        status: 'Execution Error',
        stderr: err?.response?.data?.message || err?.message || 'Unable to reach execution service.',
      });
    } finally {
      setRunning(false);
    }
  };

  // Coding progress stats
  const easySolved = CODING_PROBLEMS.filter((p) => p.difficulty === 'easy' && progress.solvedProblems.includes(p.id)).length;
  const mediumSolved = CODING_PROBLEMS.filter((p) => p.difficulty === 'medium' && progress.solvedProblems.includes(p.id)).length;
  const hardSolved = CODING_PROBLEMS.filter((p) => p.difficulty === 'hard' && progress.solvedProblems.includes(p.id)).length;

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-950 via-primary-950 to-slate-900 py-10 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-3.5 py-1 text-xs font-semibold text-secondary-300 mb-3">
                <Code2 className="w-4 h-4" /> Competitive & Interview Coding Arena
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">Code. Practice. Compete.</h1>
              <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
                Start coding from zero and progress to professional problem-solving skills across {CODING_PROBLEMS.length} structured challenges.
              </p>
            </div>

            {/* Coding Progress Summary */}
            <div className="grid grid-cols-4 gap-3 bg-white/5 border border-white/15 rounded-2xl p-4 text-white shrink-0">
              <div className="text-center px-2">
                <div className="text-xl font-black text-secondary-300">{progress.solvedProblems.length}/{CODING_PROBLEMS.length}</div>
                <div className="text-[11px] text-slate-300">Solved</div>
              </div>
              <div className="text-center px-2">
                <div className="text-xl font-black text-emerald-400">{easySolved}</div>
                <div className="text-[11px] text-slate-300">Easy</div>
              </div>
              <div className="text-center px-2">
                <div className="text-xl font-black text-amber-400">{mediumSolved}</div>
                <div className="text-[11px] text-slate-300">Medium</div>
              </div>
              <div className="text-center px-2">
                <div className="text-xl font-black text-rose-400">{hardSolved}</div>
                <div className="text-[11px] text-slate-300">Hard</div>
              </div>
            </div>
          </div>

          {/* Learning Tracks */}
          <div className="grid md:grid-cols-3 gap-4 mt-8">
            {LEARNING_TRACKS.map((track) => (
              <button
                key={track.level}
                onClick={() => setSelectedLevel(selectedLevel === track.level ? 'all' : track.level)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  selectedLevel === track.level
                    ? 'bg-primary-600/25 border-secondary-400 text-white'
                    : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm">{track.title}</span>
                  <span className="text-[11px] text-secondary-300">{track.subtitle}</span>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {track.topics.map((t) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                      {t}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Friendly Availability Notice */}
      {judge0Configured === false && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              Online code execution is temporarily unavailable. Please try again later. (You can still write and save JavaScript locally in the editor.)
            </span>
          </div>
        </div>
      )}

      {/* Main Arena Split-Screen */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Problem Selector Strip + Filters */}
        <Card padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Filter className="w-4 h-4 text-primary-600" />
              {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setSelectedLevel(lvl)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${
                    selectedLevel === lvl
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {lvl === 'all' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDiff(d)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${
                    selectedDiff === d
                      ? 'bg-secondary-600 text-white border-secondary-600'
                      : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {d === 'all' ? 'All Difficulty' : d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {filteredProblems.map((p) => {
              const solved = progress.solvedProblems.includes(p.id);
              const active = p.id === problem.id;
              return (
                <button
                  key={p.id}
                  onClick={() => handleSelectProblem(p)}
                  className={`px-3 py-2 rounded-xl border text-xs whitespace-nowrap flex items-center gap-1.5 transition-all shrink-0 ${
                    active
                      ? 'bg-primary-600 text-white border-primary-600 font-semibold'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-primary-400'
                  }`}
                >
                  {solved && <CheckCircle2 className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-emerald-500'}`} />}
                  <span>#{p.number} {p.title}</span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Split-Screen IDE */}
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {/* Left Panel: Problem Description */}
          <Card className="space-y-5 max-h-[82vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={diffBadge[problem.difficulty]} className="capitalize">
                    {problem.difficulty}
                  </Badge>
                  <Badge variant="primary" className="capitalize">
                    {problem.level}
                  </Badge>
                  <span className="text-xs text-slate-500">{problem.topic}</span>
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {problem.number}. {problem.title}
                </h2>
              </div>
              {progress.solvedProblems.includes(problem.id) && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1 rounded-full">
                  <CheckCircle2 className="w-4 h-4" /> Solved
                </span>
              )}
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{problem.description}</p>

            <div className="space-y-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Input Format</h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">{problem.inputFormat}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Output Format</h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">{problem.outputFormat}</p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Examples</h3>
              <div className="space-y-3">
                {problem.examples.map((ex, i) => (
                  <div key={i} className="rounded-xl bg-slate-100 dark:bg-slate-900 p-3.5 text-xs font-mono space-y-1.5 border border-slate-200 dark:border-slate-700">
                    <div>
                      <span className="text-slate-500 font-sans font-semibold">Input:</span>
                      <pre className="mt-0.5 text-slate-900 dark:text-slate-100 whitespace-pre-wrap">{ex.input}</pre>
                    </div>
                    <div>
                      <span className="text-slate-500 font-sans font-semibold">Output:</span>
                      <pre className="mt-0.5 text-emerald-700 dark:text-emerald-400 whitespace-pre-wrap">{ex.output}</pre>
                    </div>
                    {ex.explanation && (
                      <div className="text-slate-600 dark:text-slate-400 font-sans pt-1">
                        Explanation: {ex.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Constraints</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs font-mono text-slate-600 dark:text-slate-400">
                {problem.constraints.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Sample Test Cases ({problem.testCases.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {problem.testCases.map((tc, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCustomInput(tc.input)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-primary-50 dark:hover:bg-primary-900/30 text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    Load Case #{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Hints & Approach Explanation */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> {showHint ? 'Hide Hint' : 'Show Hint'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowExplanation((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800"
                >
                  <BookOpen className="w-3.5 h-3.5" /> {showExplanation ? 'Hide Explanation' : 'Approach Explanation'}
                </button>
              </div>

              {showHint && (
                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-900/15 border border-amber-200 dark:border-amber-800 text-xs text-slate-700 dark:text-slate-200">
                  <strong>Hint ({problem.topic}):</strong> Focus on the input constraints ({problem.constraints[0] || 'standard bounds'}) and handle edge cases such as empty, zero, or negative inputs cleanly.
                </div>
              )}

              {showExplanation && (
                <div className="p-3 rounded-xl bg-primary-50/70 dark:bg-primary-900/15 border border-primary-200 dark:border-primary-800 text-xs text-slate-700 dark:text-slate-200 space-y-1">
                  <div>
                    <strong>Explanation:</strong> Parse input tokens per the Input Format ({problem.inputFormat}), apply the standard <em>{problem.topic}</em> technique for the <em>{problem.level}</em> track, and print the exact Output Format ({problem.outputFormat}).
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Right Panel: Code Editor & Console */}
          <div className="space-y-4">
            <Card padding="none" className="overflow-hidden border-slate-700 bg-slate-900 text-slate-100">
              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-950 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Select programming language"
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value as CodingLanguage)}
                    className="bg-slate-800 border border-slate-700 text-white text-xs font-semibold rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    {(Object.keys(LANGUAGE_LABELS) as CodingLanguage[]).map((lang) => (
                      <option key={lang} value={lang}>
                        {LANGUAGE_LABELS[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-slate-300 hover:text-white hover:bg-slate-800 text-xs"
                    onClick={handleResetCode}
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-slate-600 text-slate-200 hover:bg-slate-800 hover:border-slate-500 text-xs"
                    onClick={() => executeCode(false)}
                    isLoading={running}
                    leftIcon={<Play className="w-3.5 h-3.5" />}
                  >
                    Run Code
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    className="text-xs"
                    onClick={() => executeCode(true)}
                    isLoading={running}
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                  >
                    Submit Solution
                  </Button>
                </div>
              </div>

              {/* Code Textarea */}
              <textarea
                aria-label="Code editor"
                spellCheck={false}
                value={currentCode}
                onChange={(e) =>
                  setCodeByKey((prev) => ({
                    ...prev,
                    [editorKey]: e.target.value,
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const updated = currentCode.substring(0, start) + '  ' + currentCode.substring(end);
                    setCodeByKey((prev) => ({ ...prev, [editorKey]: updated }));
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = start + 2;
                    });
                  }
                }}
                rows={15}
                className="w-full bg-slate-900 text-slate-100 font-mono text-xs sm:text-sm p-4 focus:outline-none resize-y leading-relaxed"
              />
            </Card>

            {/* Custom Test Input & Output Console */}
            <div className="grid sm:grid-cols-2 gap-4">
              <Card padding="sm">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 block">
                  Custom Test Case Input (stdin)
                </label>
                <textarea
                  rows={4}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="input font-mono text-xs"
                  placeholder="Enter stdin input..."
                />
              </Card>

              <Card padding="sm" className="bg-slate-950 text-slate-100 border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-secondary-400" /> Console Output
                  </span>
                  {consoleResult && (
                    <Badge
                      variant={
                        consoleResult.status.includes('Accepted') || consoleResult.status.includes('Executed')
                          ? 'success'
                          : consoleResult.status.includes('Not Configured')
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      {consoleResult.status}
                    </Badge>
                  )}
                </div>

                {!consoleResult ? (
                  <p className="text-xs text-slate-500 py-4">
                    Click <strong>Run Code</strong> to test custom stdin or <strong>Submit Solution</strong> to evaluate sample test cases.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs font-mono max-h-48 overflow-y-auto">
                    {consoleResult.message && (
                      <div className="font-sans text-amber-300 bg-amber-950/40 border border-amber-800/60 p-2.5 rounded-lg leading-relaxed">
                        {consoleResult.message}
                      </div>
                    )}
                    {consoleResult.stdout !== undefined && consoleResult.stdout !== '' && (
                      <div>
                        <div className="text-slate-400 font-sans">stdout:</div>
                        <pre className="text-emerald-300 whitespace-pre-wrap">{consoleResult.stdout}</pre>
                      </div>
                    )}
                    {consoleResult.stderr && (
                      <div>
                        <div className="text-slate-400 font-sans">stderr:</div>
                        <pre className="text-rose-400 whitespace-pre-wrap">{consoleResult.stderr}</pre>
                      </div>
                    )}
                    {consoleResult.cases && (
                      <div className="space-y-1.5 font-sans">
                        {consoleResult.cases.map((c) => (
                          <div key={c.caseIndex} className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-slate-200">Case #{c.caseIndex}</span>
                              <span className={c.status === 'Accepted' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                                {c.status}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1 font-mono">
                              Expected: {c.expectedOutput} | Got: {c.actualOutput || '(empty)'}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>

        {/* Submission History */}
        {progress.codingSubmissions.length > 0 && (
          <Card>
            <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-primary-600" /> Recent Submissions
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                    <th className="text-left py-2 pr-4">Problem</th>
                    <th className="text-left py-2 pr-4">Language</th>
                    <th className="text-left py-2 pr-4">Status</th>
                    <th className="text-left py-2 pr-4">Mode</th>
                    <th className="text-left py-2">Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {progress.codingSubmissions.slice(0, 8).map((sub) => (
                    <tr key={sub.id} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                        <button onClick={() => setSelectedProblemId(sub.problemId)} className="hover:text-primary-600 flex items-center gap-1">
                          {sub.problemTitle} <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                      <td className="py-2.5 pr-4 uppercase">{sub.language}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={sub.status === 'Accepted' ? 'success' : 'danger'}>{sub.status}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-slate-500">{sub.isDemo ? 'JS Sandbox' : 'Judge0'}</td>
                      <td className="py-2.5 text-slate-500">{new Date(sub.submittedAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
