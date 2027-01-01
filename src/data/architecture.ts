/**
 * The systems in the architecture explorer.
 *
 * Every node names the file that does the job, and `find` is text on the line to open. The line numbers
 * live in architecture.lines.json, written by `npm run pin:architecture`. CI runs the same script with
 * --check, so a node that stops matching its source fails the build.
 *
 * `at` is the node's column and row on the diagram. On a phone the nodes are listed in this order instead.
 */
import { commits } from './claims.ts';

export type Kind = 'input' | 'model' | 'code' | 'person' | 'store' | 'service';

export const kindLabel: Record<Kind, string> = {
  input: 'Input',
  model: 'Learned model',
  code: 'Ordinary code',
  person: 'A person decides',
  store: 'Stored data',
  service: 'Outside service',
};

export interface ArchNode {
  id: string;
  name: string;
  kind: Kind;
  at: [col: number, row: number];
  does: string;
  /** Why it is built this way. */
  why?: string;
  /** What goes wrong, or what it can't do. */
  limits?: string;
  path: string;
  find: string;
}

export interface System {
  key: string;
  name: string;
  /** One line above the diagram. */
  line: string;
  repo: string;
  sha: string;
  page?: string;
  rows: number;
  /** The part that is open at first: the one the system is about. */
  start: string;
  nodes: ArchNode[];
  edges: [from: string, to: string][];
}

export const systems: System[] = [
  {
    key: 'aegisops',
    name: 'AegisOps',
    line: 'Flood reports in, response plans out. A solver allocates, checks gate the plan, and two people have to agree.',
    repo: 'aegisops-ai',
    sha: commits.aegisopsSolver,
    page: '/work/aegisops/',
    rows: 3,
    start: 'solver',
    nodes: [
      {
        id: 'report', name: 'Field report', kind: 'input', at: [0, 0],
        does: 'Free text in English, Hindi or Hinglish. It is treated as data and never as instructions.',
        limits: 'Text that looks like an instruction to the model is flagged by pattern matching, which a careful attacker could get past.',
        path: 'aegisops/verification/injection.py', find: 'def looks_like_instruction(',
      },
      {
        id: 'reader', name: 'Reader', kind: 'model', at: [1, 0],
        does: 'A language model turns the report into a typed record. Every field has to quote the words it came from.',
        why: 'Mixed Hindi and English written in a hurry is too messy for rules.',
        limits: 'It has only been run on mock and oracle output. No live model has been evaluated here, so the project claims no accuracy for it.',
        path: 'aegisops/intake/reader.py', find: 'class Reader:',
      },
      {
        id: 'ground', name: 'Grounding check', kind: 'code', at: [2, 0],
        does: 'Drops any field whose quote is not in the report, and any number the quote does not state.',
        why: 'A made-up casualty count should disappear here, before anyone plans around it.',
        path: 'aegisops/intake/grounding.py', find: 'def quote_in_report(',
      },
      {
        id: 'triage', name: 'Triage', kind: 'person', at: [3, 0],
        does: 'An operator confirms or corrects the facts. Severity then comes from fixed rules, not from the model.',
        path: 'aegisops/intake/triage.py', find: 'class ConfirmedFields(',
      },
      {
        id: 'osrm', name: 'Road times', kind: 'service', at: [0, 1],
        does: 'Driving times between every unit and every incident, from OSRM on an OpenStreetMap extract of Lucknow.',
        limits: 'Free-flow times: it knows nothing about traffic, closures or flooded roads. If OSRM is down, straight-line times are used and the plan is marked degraded.',
        path: 'aegisops/planning/osrm.py', find: 'class OSRMProvider:',
      },
      {
        id: 'solver', name: 'CP-SAT solver', kind: 'code', at: [1, 1],
        does: 'Assigns units to incidents to minimise weighted arrival time, with a heavy penalty for anything left uncovered. Operator rules such as "keep two boats back" are typed constraints.',
        why: 'The first version asked a language model for the whole plan, and nothing guaranteed that its units existed or were free. Allocation is a small exact problem, and exact solvers are good at those.',
        limits: 'When the rules cannot all be met it names the ones that conflict. It never relaxes one quietly.',
        path: 'aegisops/planning/solver.py', find: 'def solve(',
      },
      {
        id: 'verify', name: 'Verifier', kind: 'code', at: [2, 1],
        does: '19 checks on every plan, whoever made it: units exist, are free and are used once, travel times are recomputed, critical incidents are covered, the objective matches the optimum.',
        why: 'The checks are pure functions of the plan and the scenario, so they can be tested alone and run again later.',
        limits: 'It caught 650 of 650 injected faults, but those faults were written next to the checks. That makes it a regression test, not proof against an attacker.',
        path: 'aegisops/verification/verifier.py', find: 'def verify(',
      },
      {
        id: 'decide', name: 'Approval', kind: 'person', at: [3, 1],
        does: 'A second person approves or rejects, with a reason code. Whoever proposed a plan cannot approve it.',
        why: 'One tired operator should not be able to both make and wave through a plan.',
        limits: 'There are only development and demo identities. No real sign-in is built.',
        path: 'aegisops/api/app.py', find: 'decision.proposer_sub == principal.sub',
      },
      {
        id: 'drafts', name: 'Draft messages', kind: 'model', at: [3, 2],
        does: 'A model drafts the situation report and a CAP alert from verified facts, and every number in the draft is checked again.',
        limits: 'Alerts are always marked as drafts. Nothing in the project can send one.',
        path: 'aegisops/communication/reporter.py', find: 'class Reporter:',
      },
      {
        id: 'audit', name: 'Audit chain', kind: 'store', at: [2, 2],
        does: 'Every step appends an event that carries the hash of the event before it. Any decision can be replayed from the stored record.',
        why: 'After an incident, the question is who knew what and when.',
        limits: 'Editing an event breaks the chain, and the check names the first broken link. Deleting the newest events leaves nothing behind to notice.',
        path: 'aegisops/audit/event_log.py', find: 'def verify_chain(',
      },
    ],
    edges: [
      ['report', 'reader'], ['reader', 'ground'], ['ground', 'triage'], ['triage', 'solver'], ['osrm', 'solver'],
      ['solver', 'verify'], ['verify', 'decide'], ['decide', 'drafts'], ['verify', 'audit'], ['drafts', 'audit'],
    ],
  },
  {
    key: 'cancer-fusion',
    name: 'Cancer Fusion AI',
    line: 'A skin-lesion classifier that reads a photo and a short form. A research prototype, not a diagnostic tool.',
    repo: 'cancer-fusion-ai',
    sha: commits.cancerFusionV2,
    page: '/work/cancer-fusion/',
    rows: 3,
    start: 'image',
    nodes: [
      {
        id: 'data', name: 'Photo and form', kind: 'input', at: [0, 0],
        does: 'A dermatoscope image with age, sex and body site. The API requires all three, or an explicit "unknown".',
        why: 'They used to default to 50, male and back. Anyone who skipped the form got a prediction for a patient who does not exist.',
        path: 'app.py', find: 'Required on purpose',
      },
      {
        id: 'split', name: 'Split by lesion', kind: 'code', at: [0, 1],
        does: 'Training, validation and test sets are split by lesion, not by photo.',
        why: 'Some lesions have several photos. Splitting by photo puts the same lesion on both sides and inflates every score.',
        limits: 'The function is called stratified_split and is not stratified by class. It stays as it is because every cached result depends on this exact split.',
        path: 'src/dataset.py', find: 'def stratified_split(',
      },
      {
        id: 'image', name: 'Image branch', kind: 'model', at: [1, 0],
        does: 'EfficientNetV2-S at 384 pixels, started from ImageNet weights. Version 1 was a ResNet50 at 224 pixels.',
        why: 'Most of the gain came from the recipe: crops that keep the aspect ratio, colour constancy, softer class weights, and averaging eight rotated and flipped views at test time.',
        path: 'src/v2/model.py', find: 'class FusionNet(',
      },
      {
        id: 'meta', name: 'Form branch', kind: 'model', at: [1, 1],
        does: 'Encodes age, sex and site. Fields are randomly dropped in training, so the model also works when they are missing.',
        limits: 'It adds little when predicting. With every field withheld, external balanced accuracy only falls from 0.782 to 0.774.',
        path: 'src/v2/metadata.py', find: 'class MetadataEncoder:',
      },
      {
        id: 'head', name: 'Fusion head', kind: 'model', at: [2, 0],
        does: 'Joins both branches and scores seven diagnoses.',
        limits: 'One training run. How much the result moves with the random seed has not been measured.',
        path: 'src/v2/model.py', find: 'def head(self',
      },
      {
        id: 'safety', name: 'Calibration layer', kind: 'code', at: [2, 1],
        does: 'Turns scores into usable output: a temperature for honest confidence, a threshold for the malignant flag, and a set of diagnoses that should contain the right one 90% of the time.',
        why: 'All three are fitted on validation data only, then applied unchanged to both test sets.',
        path: 'src/conformal.py', find: 'def calibrate_mondrian(',
      },
      {
        id: 'external', name: 'External test', kind: 'code', at: [3, 0],
        does: 'Scores the model on the official ISIC 2018 test set: 1,511 images, checked for overlap with the training data by image, lesion and file hash.',
        why: 'The internal test set comes from the same source as the training data, so it flatters the model. Version 1 lost seven points here.',
        path: 'src/evaluate_isic2018.py', find: 'def leakage_check(',
      },
      {
        id: 'ood', name: 'Input guard', kind: 'code', at: [2, 2],
        does: 'Rejects an image whose features sit too far from the training images.',
        limits: 'Tested on everyday photos and patterns, which are easy to reject. Ordinary phone photos of skin, the likely misuse, have not been tested. It also turns away about 1 in 20 genuine images.',
        path: 'app.py', find: 'def mahalanobis_distance(',
      },
      {
        id: 'api', name: 'Serving API', kind: 'service', at: [3, 2],
        does: 'FastAPI. Returns probabilities, the set of plausible diagnoses, the malignant flag and, on request, a Grad-CAM heatmap.',
        limits: 'It still serves version 1. Version 2 needs its weights hosted and the input guard refitted. No public instance is running.',
        path: 'app.py', find: '@app.post("/predict")',
      },
    ],
    edges: [
      ['data', 'split'], ['split', 'image'], ['split', 'meta'], ['image', 'head'], ['meta', 'head'],
      ['head', 'safety'], ['head', 'external'], ['safety', 'ood'], ['ood', 'api'],
    ],
  },
  {
    key: 'omitbench',
    name: 'OmitBench',
    line: 'Breaks real commits on purpose, so the right answer is known, then asks which detectors notice.',
    repo: 'Omitbench',
    sha: commits.omitbenchFix,
    page: '/work/omitbench/',
    rows: 3,
    start: 'mutate',
    nodes: [
      {
        id: 'commits', name: 'Merged commits', kind: 'input', at: [0, 1],
        does: 'Real commits from eight Python libraries, each adding at least one new function or class.',
        limits: '254 of the 310 functions that were broken turned out to be test functions. That skews the headline result, and I only noticed in December.',
        path: 'omitbench/experiment.py', find: 'def build_base(',
      },
      {
        id: 'mutate', name: 'Break one thing', kind: 'code', at: [1, 1],
        does: 'Deletes one new function, cuts every call to it, or empties its body.',
        why: 'Because the code did the breaking, the label is free and certain. No one has to annotate anything.',
        limits: 'These are planted omissions. Real agents may leave different gaps.',
        path: 'omitbench/mutate.py', find: 'MUTATIONS = {',
      },
      {
        id: 'guard', name: 'Leak test', kind: 'code', at: [1, 2],
        does: 'Plants a marker in the original patch and fails CI if it ever reaches a detector.',
        why: 'A detector that can see the original patch gets a perfect score and proves nothing.',
        path: 'tests/test_leakage.py', find: 'canary',
      },
      {
        id: 'grep', name: 'Line search', kind: 'code', at: [2, 0],
        does: 'Looks for the name as text. The honest baseline: a detector that cannot beat it is not worth having.',
        path: 'omitbench/detectors.py', find: 'def d_grep(',
      },
      {
        id: 'p1', name: 'My detector', kind: 'code', at: [2, 1],
        does: 'Parses the code and asks one question: is this name defined where the plan said?',
        why: 'It is exact, free to run and explains itself.',
        limits: 'It is blind by design to a function that exists and is never called, or exists and is empty.',
        path: 'omitbench/detectors.py', find: 'def d_defined(',
      },
      {
        id: 'judges', name: 'LLM judges', kind: 'model', at: [2, 2],
        does: 'Language models read the same diff and answer for every requirement. Responses are cached by content, so a rerun costs nothing.',
        why: 'Each judge is pinned to one provider and precision, because the same model name can mean different weights.',
        limits: 'The diff was too long for the judges on 12 of 310 instances and had to be cut. That works against them, and it is reported.',
        path: 'omitbench/judges.py', find: 'class JudgeConfig:',
      },
      {
        id: 'score', name: 'Scoring', kind: 'code', at: [3, 1],
        does: 'Matthews correlation for each detector, and a paired bootstrap of the difference, resampled by commit.',
        why: 'Flagging everything scores a respectable F1 here and a correlation of zero. Requirements from one commit are not independent, so they are resampled together.',
        path: 'scripts/analyze.py', find: 'PAIRED cluster bootstrap',
      },
      {
        id: 'gate', name: 'Pull request gate', kind: 'service', at: [3, 2],
        does: 'A GitHub Action that runs my detector on a pull request and comments when something on its checklist is missing.',
        why: 'It ships the detector that raises fewer false alarms, not the one with the best overall score. People switch off a check that cries wolf.',
        limits: 'It needs an explicit checklist. Guessing the requirements from prose made the detector worse than useless.',
        path: 'omitbench/gate.py', find: 'def score_pr(',
      },
    ],
    edges: [
      ['commits', 'mutate'], ['mutate', 'guard'], ['mutate', 'grep'], ['mutate', 'p1'], ['mutate', 'judges'],
      ['grep', 'score'], ['p1', 'score'], ['judges', 'score'], ['p1', 'gate'],
    ],
  },
  {
    key: 'startup',
    name: 'Startup Success Predictor',
    line: 'From a Crunchbase snapshot to a calibrated probability, without the columns that give the answer away.',
    repo: 'startup-success-predictor',
    sha: commits.startup,
    page: '/work/startup-success-predictor/',
    rows: 3,
    start: 'features',
    nodes: [
      {
        id: 'raw', name: 'Crunchbase snapshot', kind: 'input', at: [0, 0],
        does: '66,368 companies as they stood in late 2015. 13,334 have a known outcome: acquired, public or closed.',
        why: 'Companies still operating are dropped. Counting them as failures is the usual mistake with this dataset.',
        limits: 'Failures are under-reported, so the success rate in the data is higher than in life.',
        path: 'src/data/build.py', find: 'def label_and_filter(',
      },
      {
        id: 'split', name: 'Split by time', kind: 'code', at: [1, 0],
        does: 'Trains on companies dated before December 2011 and tests on later ones. The date is when a company was founded, or first funded if that is missing.',
        why: 'The job is to judge companies the model has never met, so a random split would be too easy.',
        limits: 'Newer companies have had less time to succeed: 26.7% in the test set against 59.8% in training.',
        path: 'src/data/build.py', find: 'def time_based_split(',
      },
      {
        id: 'features', name: 'Two feature sets', kind: 'code', at: [2, 0],
        does: 'A clean set of five inputs, and a full set that adds total funding, number of rounds and funding span.',
        why: 'Those three were recorded after the outcome was known. Keeping both sets shows exactly how much they inflate the score.',
        path: 'src/data/schema.py', find: 'LEAKY_COLUMNS = ',
      },
      {
        id: 'model', name: 'Boosted trees', kind: 'model', at: [3, 0],
        does: '100 small decision trees per model, with imputation and encoding fitted inside the same pipeline, on training rows only.',
        limits: 'Plain logistic regression does as well or slightly better. With this few inputs the trees have little extra to find.',
        path: 'src/models/train.py', find: 'def build_pipeline(',
      },
      {
        id: 'calibrate', name: 'Calibration', kind: 'code', at: [3, 1],
        does: 'Maps raw scores to probabilities on 2,135 rows that neither the trees nor the test ever used.',
        limits: 'It did not help. The Brier score went from 0.143 to 0.150, and the model card shows both curves.',
        path: 'src/models/calibrate.py', find: 'def _calibrate_one(',
      },
      {
        id: 'explain', name: 'Explanation', kind: 'code', at: [2, 1],
        does: 'SHAP contributions, a bootstrap confidence band and the percentile against the training companies.',
        why: 'Below a confidence the user sets, the app declines to call it.',
        path: 'src/models/explain.py', find: 'def explain_prediction(',
      },
      {
        id: 'advisor', name: 'Advisor retrieval', kind: 'code', at: [1, 1],
        does: 'Finds passages in six sourced documents with TF-IDF, then reorders them so they do not all say the same thing.',
        why: 'An embedding model needed about 367 MB by itself, which the free host does not have room for. On 21 passages it was not worth it.',
        limits: 'It retrieves and quotes. It does not write answers: the step that would hand the passages to a language model is left unbuilt.',
        path: 'src/advisor/retrieval.py', find: 'def mmr_rerank(',
      },
      {
        id: 'app', name: 'Web app', kind: 'service', at: [1, 2],
        does: 'Streamlit: predictor, analytics and advisor. This one is live.',
        limits: 'The free host puts it to sleep when nobody visits, so the first load can take a minute.',
        path: 'app.py', find: 'st.tabs([',
      },
      {
        id: 'api', name: 'API', kind: 'service', at: [3, 2],
        does: 'FastAPI with single and batch prediction. Models load once at startup, and inputs are validated.',
        limits: 'It runs locally and in tests. No public instance is deployed.',
        path: 'api.py', find: '@app.post("/predict", ',
      },
    ],
    edges: [
      ['raw', 'split'], ['split', 'features'], ['features', 'model'], ['model', 'calibrate'], ['calibrate', 'explain'],
      ['explain', 'app'], ['advisor', 'app'], ['calibrate', 'api'],
    ],
  },
  {
    key: 'neural-forge',
    name: 'NeuralForge',
    line: 'Draw an image pipeline as a graph, and a server checks it, runs it and only repeats what changed.',
    repo: 'neural-forge',
    sha: commits.neuralForge,
    page: '/work/neural-forge/',
    rows: 3,
    start: 'cache',
    nodes: [
      {
        id: 'editor', name: 'Graph editor', kind: 'input', at: [0, 0],
        does: 'React Flow canvas with a Zustand store. It refuses a connection between ports of different types while you are still dragging.',
        path: 'frontend/src/store/graphStore.js', find: 'export function isConnectionValid(',
      },
      {
        id: 'api', name: 'API', kind: 'service', at: [1, 0],
        does: 'FastAPI. Runs can be started over REST, or over a WebSocket that streams each step as it happens.',
        why: 'An invalid graph or a failed run has the same shape either way: a stable code and a readable message, never a Python traceback.',
        path: 'backend/api/routes.py', find: '@app.websocket("/ws/execute")',
      },
      {
        id: 'validate', name: 'Validation', kind: 'code', at: [2, 0],
        does: 'Checks node types, ports, required inputs, type compatibility and cycles before anything runs, and reports every problem at once.',
        why: 'The editor checks too, but a server cannot trust what a browser sends it.',
        path: 'backend/graph.py', find: 'def validate(self',
      },
      {
        id: 'order', name: 'Ordering', kind: 'code', at: [3, 0],
        does: "Kahn's algorithm, with ties broken by node ID.",
        why: 'The same graph always runs in the same order, which makes a failure repeatable.',
        path: 'backend/graph.py', find: 'def topological_sort(',
      },
      {
        id: 'manager', name: 'Job manager', kind: 'code', at: [1, 1],
        does: 'Gives each run its own ID, executor and cancel switch, and limits how many run at once.',
        why: 'A GPU usually handles one job at a time, so the default limit is one and the rest wait.',
        path: 'backend/execution_manager.py', find: 'class ExecutionManager:',
      },
      {
        id: 'executor', name: 'Executor', kind: 'code', at: [2, 1],
        does: 'Runs the nodes in order. When one fails, everything that depends on it is skipped and unrelated branches carry on.',
        path: 'backend/executor.py', find: 'class Executor:',
      },
      {
        id: 'cache', name: 'Cache', kind: 'store', at: [3, 1],
        does: "Keys each output by the node's own inputs plus the keys of everything upstream. Change one setting and only that node and the ones after it run again.",
        limits: 'It lives in memory, so a restart empties it.',
        path: 'backend/executor.py', find: 'class ExecutionCache:',
      },
      {
        id: 'nodes', name: 'Node library', kind: 'model', at: [2, 2],
        does: '13 node types: load a diffusion model, encode a prompt, sample, decode, apply ControlNet or a LoRA, upscale, save.',
        limits: 'The automated tests use small stand-in nodes, so the diffusion nodes themselves are not covered by CI.',
        path: 'backend/nodes/base.py', find: 'class NodeRegistry:',
      },
      {
        id: 'history', name: 'Workflows and history', kind: 'store', at: [1, 2],
        does: 'Plain versioned files. Workflows can be saved and reloaded, and every finished run keeps its graph, timings, cache counts and error.',
        limits: 'Saved PNGs are meant to carry the workflow that made them. The code that embeds it exists, but nothing hands it the workflow yet, so the files come out without one.',
        path: 'backend/persistence.py', find: 'class ExecutionHistoryStore:',
      },
    ],
    edges: [
      ['editor', 'api'], ['api', 'validate'], ['validate', 'order'], ['api', 'manager'], ['manager', 'executor'],
      ['order', 'executor'], ['executor', 'cache'], ['executor', 'nodes'], ['manager', 'history'],
    ],
  },
  {
    key: 'cinemind',
    name: 'CineMind',
    line: 'A film recommender built so that it can never see the future, after an early version did.',
    repo: 'cinemind-ai',
    sha: commits.cinemind,
    page: '/work/cinemind/',
    rows: 3,
    start: 'pit',
    nodes: [
      {
        id: 'ratings', name: 'MovieLens-1M', kind: 'input', at: [0, 0],
        does: 'A million ratings. Four stars or more counts as a positive.',
        limits: 'The licence does not allow sharing the data, so a script downloads it and checks the published MD5.',
        path: 'data/load_movielens.py', find: 'def build_interactions(',
      },
      {
        id: 'pit', name: 'Point-in-time features', kind: 'code', at: [1, 0],
        does: 'Builds every feature from events before the moment being predicted: average rating, activity, taste so far.',
        why: 'In the first version every average included the very event being predicted, so the model saw the answer.',
        path: 'feature_store/point_in_time.py', find: 'def compute_user_pit_features(',
      },
      {
        id: 'split', name: 'Last rating held out', kind: 'code', at: [0, 1],
        does: "Each user's most recent first-time positive is kept back for testing.",
        path: 'recommendation_service/train.py', find: 'def make_split(',
      },
      {
        id: 'towers', name: 'Two towers', kind: 'model', at: [2, 0],
        does: 'One small network for the user and one for the film. The closer the two outputs, the better the match.',
        why: 'The film tower also learns a vector per film. Without it, 24% of the catalogue shared one identical genre vector and the model lost to nearest neighbours.',
        path: 'recommendation_service/model.py', find: 'class TwoTowerModel(',
      },
      {
        id: 'loss', name: 'Corrected loss', kind: 'model', at: [3, 0],
        does: 'Other films in the batch serve as wrong answers, with a correction for how often popular films appear there.',
        path: 'recommendation_service/model.py', find: 'def in_batch_softmax_loss(',
      },
      {
        id: 'eval', name: 'Point-in-time evaluation', kind: 'code', at: [2, 1],
        does: 'Ranks the whole catalogue for each user with features frozen at their cutoff, beside popularity and nearest neighbours.',
        why: 'Freezing the features here is what exposed the leak: the same model dropped from 0.1844 to 0.1384.',
        path: 'recommendation_service/train.py', find: 'def evaluate_point_in_time(',
      },
      {
        id: 'oracle', name: 'Oracle ceiling', kind: 'code', at: [3, 1],
        does: "On synthetic data the true tastes are known, so an oracle can rank by them. That score is the most any model could honestly get.",
        why: 'The retracted result was above it. A model that beats a perfect recommender has seen the answers.',
        path: 'recommendation_service/train.py', find: 'def oracle_baseline(',
      },
      {
        id: 'index', name: 'Vector index', kind: 'store', at: [1, 2],
        does: 'FAISS over the film vectors, built in its own process.',
        why: 'On a Mac, loading torch and FAISS together aborts or hangs, because each brings its own OpenMP.',
        path: 'recommendation_service/build_index.py', find: 'def build_index(',
      },
      {
        id: 'serve', name: 'Serving API', kind: 'service', at: [2, 2],
        does: 'FastAPI: fetch features, find candidates, rank them, and explain a match.',
        limits: 'It serves the synthetic demo only. The MovieLens models are never deployed, and the Docker setup is untested.',
        path: 'recommendation_service/main.py', find: '@app.get("/recommend/{user_id}"',
      },
    ],
    edges: [
      ['ratings', 'pit'], ['ratings', 'split'], ['pit', 'towers'], ['towers', 'loss'], ['split', 'eval'],
      ['towers', 'eval'], ['oracle', 'eval'], ['index', 'serve'],
    ],
  },
];

export const system = (key: string) => {
  const s = systems.find((x) => x.key === key);
  if (!s) throw new Error(`no architecture for ${key}`);
  return s;
};
