// The résumé under a file name a recruiter can find again. Same bytes as public/resume.pdf,
// which stays because older links point at it.
import fs from 'node:fs';

export const GET = () =>
  new Response(fs.readFileSync('public/resume.pdf'), { headers: { 'Content-Type': 'application/pdf' } });
