import type { ClaimId } from './claims';

export const papers = {
  iia: {
    title: 'Detecting Silent Implementation Integrity Failures in AI-Generated Code: A Static Analysis Approach',
    authors: 'Avnish Singh',
    venue: 'Preprint, 2026.',
    pdf: 'https://avnish1505.github.io/iia-preprint/IIA_preprint.pdf',
    page: 'https://avnish1505.github.io/iia-preprint/',
    code: 'https://github.com/Avnish1505/aegisops-ai/tree/main/aegisops/integrity_analyzer',
  },
  law: {
    title: 'Emergence of Artificial Intelligence in Law and Legal Technology',
    authors: 'Arya Pratap Singh, Avnish Singh',
    venue: 'ADG 2026 International Conference.',
    pdf: '/research-paper.pdf',
  },
} as const;

export const posts = [
  {
    key: 'cancerFusion',
    title: 'The model that failed away from home',
    date: 'October 2026',
    href: 'https://avnish1505.github.io/Cancer-Fusion-AI-blog/',
    summary: 'Why my skin-lesion classifier lost seven points on the ISIC 2018 test set, the fix that only moved the errors, and the rebuild that took external balanced accuracy from 0.653 to 0.782.',
  },
  {
    key: 'omitbench',
    title: 'The detector that lost: building OmitBench',
    date: 'August 2026, corrected December 2026',
    href: 'https://avnish1505.github.io/omitbench-engineering-blog/',
    summary: "A benchmark for silent omissions in AI-agent code patches, and the measurements that didn't flatter it.",
  },
  {
    key: 'aegisops',
    title: 'Building AegisOps AI: engineering a human-supervised crisis decision-support platform',
    date: 'August 2026, updated September 2026',
    href: 'https://avnish1505.github.io/aegisops-ai-blog/',
    summary: 'Ports and adapters, LLM output validated against the real scenario, and a deterministic safety layer that has the final say before a human does.',
  },
] as const;

export type PostKey = (typeof posts)[number]['key'];
export const post = (key: PostKey) => posts.find((p) => p.key === key)!;

export const notes = {
  title: 'ML in 30 Days',
  href: 'https://avnish1505.github.io/ml/',
  code: 'https://github.com/Avnish1505/ml',
  summary: 'My study notes as a site: classical ML, transformers, RAG and agents, one day at a time, each with five questions to answer from memory.',
} as const;

const gh = (repo: string) => `https://github.com/Avnish1505/${repo}`;
export const liveApp = 'https://startup-success-predictor-d5u63hesntzh5ayhsm64ds.streamlit.app/';

/** The case studies, in reading order. Each one ends with a link to the next. */
export const caseStudies: { href: string; name: string; line: string }[] = [
  { href: '/work/cancer-fusion/', name: 'Cancer Fusion AI', line: 'A skin-lesion classifier that failed on outside images, and the rebuild.' },
  { href: '/work/aegisops/', name: 'AegisOps', line: 'Flood response planning where checks can stop a plan and two people have to agree.' },
  { href: '/work/omitbench/', name: 'OmitBench', line: 'A benchmark for what coding agents leave out without saying so.' },
  { href: '/work/startup-success-predictor/', name: 'Startup Success Predictor', line: 'A live model, without the columns that gave the answer away.' },
  { href: '/work/neural-forge/', name: 'NeuralForge', line: 'A visual editor for image-generation pipelines that only repeats what changed.' },
  { href: '/work/cinemind/', name: 'CineMind', line: 'A film recommender that beat a perfect oracle, which can\'t happen.' },
  { href: '/work/integrity-analyzer/', name: 'Integrity Analyzer', line: 'Finds safety checks that AI-written code defines and never calls.' },
];

/** Below the featured projects: one line each, and the correction where there was one. */
export const more: { name: string; href: string; line: string; was?: ClaimId; now?: ClaimId; unit?: string; links: { label: string; href: string }[] }[] = [
  {
    name: 'CineMind', href: '/work/cinemind/',
    line: 'A two-tower film recommender in PyTorch. Its best score beat an oracle that knew every user’s taste, which is impossible. The features had seen the answer.',
    was: 'cm.retracted', now: 'cm.asof', unit: 'Recall@10, synthetic data',
    links: [{ label: 'Case study', href: '/work/cinemind/' }, { label: 'Code', href: gh('cinemind-ai') }],
  },
  {
    name: 'Plant Disease Detector', href: gh('plant-disease-detector'),
    line: 'MobileNetV2 on three tomato leaf classes, in a Streamlit app. Testing the app itself, not the notebook, showed it was feeding the model blue where it expected red.',
    was: 'pd.before', now: 'pd.holdout', unit: 'accuracy, 30 held-out images',
    links: [{ label: 'Code', href: gh('plant-disease-detector') }],
  },
  {
    name: 'Integrity Analyzer', href: '/work/integrity-analyzer/',
    line: 'The tool at the top of this page. It finds safety checks that AI-written code defines and never calls.',
    links: [{ label: 'Case study', href: '/work/integrity-analyzer/' }, { label: 'Preprint', href: papers.iia.pdf }, { label: 'Code', href: papers.iia.code }],
  },
  {
    name: 'AgentGrade', href: '/logs/the-guardrail-that-never-ran/',
    line: 'A Salesforce Agentforce agent for returns, with a Python harness that tests it from outside. The harness found that its main guardrail never runs.',
    links: [{ label: 'What the harness found', href: '/logs/the-guardrail-that-never-ran/' }, { label: 'Code', href: gh('agentgrade') }],
  },
];

/** Skills, each with the projects where the code can be read. */
export const expertise: { area: string; what: string; where: { label: string; href: string }[] }[] = [
  {
    area: 'Machine learning',
    what: 'scikit-learn, pandas, NumPy, gradient boosting, feature engineering, time-based validation, calibration, SHAP',
    where: [{ label: 'Startup Success Predictor', href: '/work/startup-success-predictor/' }, { label: 'CineMind', href: '/work/cinemind/' }],
  },
  {
    area: 'Deep learning',
    what: 'PyTorch, timm, transfer learning (ResNet50, EfficientNetV2), image and tabular fusion, two-tower retrieval, Grad-CAM, conformal prediction',
    where: [{ label: 'Cancer Fusion AI', href: '/work/cancer-fusion/' }, { label: 'CineMind', href: '/work/cinemind/' }],
  },
  {
    area: 'LLM systems',
    what: 'LLM judges, schema-constrained output, grounding against the source text, retrieval and reranking, prompt and cost control',
    where: [{ label: 'OmitBench', href: '/work/omitbench/' }, { label: 'AegisOps', href: '/work/aegisops/' }, { label: 'Startup Success Predictor', href: '/work/startup-success-predictor/' }],
  },
  {
    area: 'Agents and evaluation',
    what: 'Agentforce agent with scripted guardrails, outside test harnesses, checks on coding-agent patches, paired bootstrap tests, experiments with the bar set in advance',
    where: [{ label: 'AgentGrade', href: '/logs/the-guardrail-that-never-ran/' }, { label: 'OmitBench', href: '/work/omitbench/' }],
  },
  {
    area: 'Backend',
    what: 'Python, FastAPI, REST and WebSockets, PostgreSQL with PostGIS, SQLAlchemy, OR-Tools, Docker Compose, OpenTelemetry',
    where: [{ label: 'AegisOps', href: '/work/aegisops/' }, { label: 'NeuralForge', href: '/work/neural-forge/' }],
  },
  {
    area: 'Interfaces and delivery',
    what: 'TypeScript, React, React Flow, Streamlit, pytest, Playwright, GitHub Actions',
    where: [{ label: 'NeuralForge', href: '/work/neural-forge/' }, { label: 'AegisOps', href: '/work/aegisops/' }],
  },
];

/** What I'm working on. Date every entry, and remove it when it stops being true. */
export const building = {
  date: '1 January 2027',
  title: 'Does telling a coding agent to check its work help?',
} as const;
