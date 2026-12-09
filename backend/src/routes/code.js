const express = require('express');
const config = require('../config/env');

const router = express.Router();

// Standard Judge0 CE language IDs
const LANGUAGE_IDS = {
  c: 50,
  cpp: 54,
  java: 62,
  python: 71,
  javascript: 63,
};

function isJudge0Configured() {
  return Boolean(config.judge0ApiUrl && config.judge0ApiKey);
}

async function submitToJudge0({ sourceCode, languageId, stdin }) {
  const headers = {
    'Content-Type': 'application/json',
    'X-RapidAPI-Key': config.judge0ApiKey,
  };
  if (config.judge0ApiHost) {
    headers['X-RapidAPI-Host'] = config.judge0ApiHost;
  }

  const endpoint = `${config.judge0ApiUrl.replace(/\/$/, '')}/submissions?base64_encoded=false&wait=true`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      source_code: sourceCode,
      language_id: languageId,
      stdin: stdin || '',
      cpu_time_limit: 5,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Judge0 API error (${response.status}): ${text}`);
  }

  return response.json();
}

router.get('/status', (_req, res) => {
  return res.json({
    success: true,
    data: {
      judge0Configured: isJudge0Configured(),
      supportedLanguages: Object.keys(LANGUAGE_IDS),
    },
  });
});

router.post('/execute', async (req, res) => {
  const { language, sourceCode, stdin = '', testCases = [] } = req.body || {};

  if (!language || !LANGUAGE_IDS[language]) {
    return res.status(400).json({ success: false, message: 'Unsupported programming language.' });
  }
  if (!sourceCode || typeof sourceCode !== 'string' || !sourceCode.trim()) {
    return res.status(400).json({ success: false, message: 'Source code cannot be empty.' });
  }

  if (!isJudge0Configured()) {
    return res.json({
      success: true,
      data: {
        configured: false,
        status: 'Not Configured',
        message:
          'Live code execution requires Judge0 credentials (JUDGE0_API_URL and JUDGE0_API_KEY in backend/.env). Never executing untrusted code on the app server.',
      },
    });
  }

  try {
    const languageId = LANGUAGE_IDS[language];

    // Run against test cases if provided (Submit mode)
    if (Array.isArray(testCases) && testCases.length > 0) {
      const results = [];
      let overallStatus = 'Accepted';

      for (let i = 0; i < testCases.length; i += 1) {
        const tc = testCases[i];
        const result = await submitToJudge0({
          sourceCode,
          languageId,
          stdin: tc.input || '',
        });

        const statusId = result.status?.id;
        const statusDesc = result.status?.description || 'Unknown';
        const stdout = (result.stdout || '').trim();
        const expected = (tc.expectedOutput || '').trim();

        let caseStatus = statusDesc;
        if (statusId === 3) {
          caseStatus = stdout === expected ? 'Accepted' : 'Wrong Answer';
        } else if (statusId === 6) {
          caseStatus = 'Compilation Error';
        } else if (statusId === 5) {
          caseStatus = 'Time Limit Exceeded';
        } else if (statusId >= 7 && statusId <= 12) {
          caseStatus = 'Runtime Error';
        }

        if (caseStatus !== 'Accepted' && overallStatus === 'Accepted') {
          overallStatus = caseStatus;
        }

        results.push({
          caseIndex: i + 1,
          input: tc.input,
          expectedOutput: expected,
          actualOutput: stdout,
          stderr: result.stderr || result.compile_output || '',
          status: caseStatus,
          time: result.time,
          memory: result.memory,
        });

        if (caseStatus === 'Compilation Error') break;
      }

      return res.json({
        success: true,
        data: {
          configured: true,
          status: overallStatus,
          results,
        },
      });
    }

    // Single Run mode with custom stdin
    const result = await submitToJudge0({ sourceCode, languageId, stdin });
    const statusId = result.status?.id;
    let status = result.status?.description || 'Finished';
    if (statusId === 6) status = 'Compilation Error';
    else if (statusId === 5) status = 'Time Limit Exceeded';
    else if (statusId >= 7 && statusId <= 12) status = 'Runtime Error';

    return res.json({
      success: true,
      data: {
        configured: true,
        status,
        stdout: result.stdout || '',
        stderr: result.stderr || '',
        compileOutput: result.compile_output || '',
        time: result.time,
        memory: result.memory,
      },
    });
  } catch (err) {
    return res.status(502).json({
      success: false,
      message: err instanceof Error ? err.message : 'Judge0 execution request failed.',
    });
  }
});

module.exports = router;
