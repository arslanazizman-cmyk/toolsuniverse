import { checkSimilarity, type SimilarityResult } from './textEngine';

export type RewriteStrength = 'light' | 'balanced' | 'strong';

export interface RewriteChange {
  from: string;
  to: string;
  kind: 'phrase' | 'synonym' | 'structure' | 'connector';
}

export interface TextSegment {
  text: string;
  matched?: boolean;
  changed?: boolean;
  stillMatched?: boolean;
}

export interface PlagiarismRewriteOptions {
  strength?: RewriteStrength;
  /** Maximum acceptable similarity percentage (default 9, i.e., strictly < 10%). */
  targetMaxPct?: number;
  /** Variation seed so clicking "Re-rewrite" produces fresh wording. */
  variationSeed?: number;
}

export interface PlagiarismRewriteResult {
  originalText: string;
  rewrittenText: string;
  before: SimilarityResult;
  after: SimilarityResult;
  targetMaxPct: number;
  achievedUnderTarget: boolean;
  reductionPct: number;
  passesUsed: number;
  changes: RewriteChange[];
  originalSegments: TextSegment[];
  rewrittenSegments: TextSegment[];
}

export const SAMPLE_PLAGIARISM_TEXT =
  'Artificial intelligence is rapidly transforming the modern workplace by helping companies automate repetitive tasks and improve overall productivity. Many students and professionals use digital tools every single day in order to manage their projects, analyze large amounts of data, and make better decisions faster. However, organizations must also keep in mind that technology requires proper training and clear guidelines so that people can achieve reliable results without sacrificing quality.';

export const SAMPLE_REFERENCE_SOURCE =
  'Artificial intelligence is rapidly transforming the modern workplace by helping companies automate repetitive tasks and improve overall productivity. Many students and professionals use digital tools every single day in order to manage their projects, analyze large amounts of data, and make better decisions faster. Organizations must also keep in mind that technology requires proper training and clear guidelines so that people can achieve reliable results.';

// Multi-word phrase paraphrases (longest keys applied first)
const PHRASE_REPLACEMENTS: [string, string[]][] = [
  ['in order to', ['so as to', 'to effectively', 'for the purpose of', 'aiming to']],
  ['due to the fact that', ['because', 'given that', 'seeing that', 'since']],
  ['as a result of', ['following', 'stemming from', 'owing to', 'because of']],
  ['as a result', ['consequently', 'therefore', 'thus', 'accordingly']],
  ['in addition to', ['alongside', 'beyond', 'besides', 'apart from']],
  ['on the other hand', ['conversely', 'by contrast', 'alternatively', 'meanwhile']],
  ['at the same time', ['simultaneously', 'concurrently', 'equally', 'alongside this']],
  ['for the purpose of', ['intended to', 'designed to', 'aimed at', 'to']],
  ['a large number of', ['numerous', 'countless', 'a wide array of', 'many']],
  ['large amounts of', ['vast quantities of', 'substantial volumes of', 'extensive', 'abundant']],
  ['a lot of', ['plenty of', 'numerous', 'substantial', 'considerable']],
  ['play an important role', ['serve a vital function', 'hold major significance', 'matter greatly', 'contribute substantially']],
  ['plays an important role', ['serves a vital function', 'holds major significance', 'matters greatly', 'contributes substantially']],
  ['every single day', ['each day', 'on a daily basis', 'daily', 'day after day']],
  ['keep in mind that', ['remember that', 'bear in mind that', 'recognize that', 'note that']],
  ['keep in mind', ['remember', 'note', 'bear in mind', 'recognize']],
  ['make better decisions', ['reach stronger judgments', 'arrive at sounder choices', 'choose more wisely', 'decide more effectively']],
  ['for example', ['for instance', 'to illustrate', 'as one case', 'specifically']],
  ['such as', ['including', 'like', 'for instance', 'ranging from']],
  ['based on', ['drawn from', 'grounded in', 'derived from', 'built upon']],
  ['take into account', ['consider', 'factor in', 'weigh', 'account for']],
  ['in terms of', ['regarding', 'concerning', 'with respect to', 'around']],
  ['with respect to', ['regarding', 'concerning', 'about', 'in relation to']],
  ['is able to', ['can', 'has the capacity to', 'manages to', 'remains able to']],
  ['are able to', ['can', 'have the capacity to', 'manage to', 'remain able to']],
  ['have the ability to', ['can', 'possess the capacity to', 'are equipped to']],
  ['carry out', ['conduct', 'execute', 'perform', 'complete']],
  ['find out', ['discover', 'uncover', 'determine', 'learn']],
  ['point out', ['highlight', 'emphasize', 'underscore', 'note']],
  ['make sure', ['ensure', 'verify', 'confirm', 'guarantee']],
  ['come up with', ['devise', 'formulate', 'generate', 'develop']],
  ['look into', ['examine', 'investigate', 'explore', 'inspect']],
  ['deal with', ['handle', 'address', 'manage', 'tackle']],
  ['depend on', ['rely upon', 'hinge on', 'rest on', 'count on']],
  ['focus on', ['concentrate on', 'prioritize', 'center on', 'emphasize']],
  ['lead to', ['trigger', 'produce', 'generate', 'result in']],
  ['result in', ['produce', 'bring about', 'cause', 'yield']],
  ['according to', ['as reported by', 'per', 'as noted by', 'following']],
  ['in spite of', ['despite', 'notwithstanding', 'regardless of']],
  ['even though', ['although', 'while', 'despite the fact that']],
  ['because of', ['owing to', 'given', 'due to', 'thanks to']],
  ['so that', ['ensuring that', 'such that', 'in a way that', 'so']],
  ['at least', ['no fewer than', 'a minimum of', 'minimally']],
  ['up to date', ['current', 'modern', 'contemporary', 'fresh']],
  ['over time', ['gradually', 'progressively', 'as time passes']],
  ['in fact', ['indeed', 'actually', 'notably', 'in reality']],
  ['in general', ['broadly', 'overall', 'typically', 'generally']],
  ['in short', ['briefly', 'essentially', 'to summarize']],
  ['in conclusion', ['ultimately', 'to conclude', 'finally', 'overall']],
  ['most of the', ['the majority of', 'nearly all', 'most']],
  ['all of the', ['every', 'each of the', 'the entire']],
  ['one of the', ['among the', 'a key', 'a notable']],
  ['part of the', ['within the', 'a segment of', 'inside the']],
  ['is rapidly', ['is swiftly', 'is steadily', 'is quickly']],
  ['are rapidly', ['are swiftly', 'are steadily', 'are quickly']],
  ['without sacrificing', ['while preserving', 'while maintaining', 'without losing', 'without compromising']],
  ['achieve reliable results', ['deliver dependable outcomes', 'attain consistent outputs', 'produce trustworthy findings']],
  ['proper training', ['adequate instruction', 'structured coaching', 'sound preparation', 'thorough guidance']],
  ['clear guidelines', ['explicit standards', 'defined policies', 'transparent rules', 'straightforward frameworks']],
  ['overall productivity', ['total efficiency', 'collective output', 'general performance', 'broad effectiveness']],
  ['repetitive tasks', ['routine duties', 'recurring chores', 'monotonous jobs', 'cyclical assignments']],
  ['modern workplace', ['contemporary office', 'present-day workspace', 'current business environment']],
  ['artificial intelligence', ['machine intelligence', 'intelligent automation', 'smart software', 'AI innovation']],
  ['digital tools', ['online utilities', 'electronic apps', 'web-based platforms', 'software solutions']],
  ['students and professionals', ['learners and practitioners', 'scholars and specialists', 'pupils and working experts']],
  ['manage their projects', ['oversee their assignments', 'coordinate their initiatives', 'organize ongoing work']],
  ['analyze large', ['evaluate substantial', 'examine extensive', 'interpret vast']],
  ['cost less than', ['are more affordable than', 'sell for less than', 'demand smaller budgets than']],
  ['accounts for', ['represents', 'makes up', 'comprises', 'constitutes']],
  ['more than ever', ['beyond previous levels', 'increasingly', 'unlike earlier years']],
  ['less than ever', ['far below earlier levels', 'remarkably low', 'lower than previously']],
  ['headquarters in', ['main offices in', 'base located in', 'central campus in']],
  ['for daily', ['suited to everyday', 'for routine', 'designed for regular']],
];

// Single-word synonym pools (lowercase key -> safe alternatives)
const SYNONYM_MAP: Record<string, string[]> = {
  // Verbs & participles
  transforming: ['reshaping', 'redefining', 'revolutionizing', 'modernizing'],
  transform: ['reshape', 'redefine', 'overhaul', 'convert'],
  transforms: ['reshapes', 'redefines', 'overhauls', 'converts'],
  transformed: ['reshaped', 'redefined', 'overhauled', 'converted'],
  helping: ['assisting', 'enabling', 'supporting', 'aiding'],
  help: ['assist', 'support', 'enable', 'aid'],
  helps: ['assists', 'supports', 'enables', 'aids'],
  helped: ['assisted', 'supported', 'enabled', 'aided'],
  automate: ['streamline', 'mechanize', 'simplify', 'systematize'],
  automated: ['streamlined', 'mechanized', 'computerized'],
  automating: ['streamlining', 'mechanizing', 'systematizing'],
  improve: ['enhance', 'strengthen', 'boost', 'elevate'],
  improves: ['enhances', 'strengthens', 'boosts', 'elevates'],
  improved: ['enhanced', 'strengthened', 'boosted', 'elevated'],
  improving: ['enhancing', 'strengthening', 'boosting', 'refining'],
  use: ['utilize', 'employ', 'apply', 'leverage'],
  uses: ['utilizes', 'employs', 'applies', 'leverages'],
  used: ['utilized', 'employed', 'applied', 'leveraged'],
  using: ['utilizing', 'employing', 'applying', 'leveraging'],
  manage: ['coordinate', 'oversee', 'organize', 'direct'],
  manages: ['coordinates', 'oversees', 'organizes', 'directs'],
  managed: ['coordinated', 'overseen', 'organized', 'directed'],
  managing: ['coordinating', 'overseeing', 'organizing', 'directing'],
  analyze: ['evaluate', 'examine', 'assess', 'interpret'],
  analyzes: ['evaluates', 'examines', 'assesses', 'interprets'],
  analyzed: ['evaluated', 'examined', 'assessed', 'interpreted'],
  analyzing: ['evaluating', 'examining', 'assessing', 'interpreting'],
  make: ['create', 'produce', 'craft', 'formulate'],
  makes: ['creates', 'produces', 'crafts', 'formulates'],
  made: ['created', 'produced', 'crafted', 'formed'],
  making: ['creating', 'producing', 'crafting', 'forming'],
  require: ['demand', 'need', 'call for', 'necessitate'],
  requires: ['demands', 'needs', 'calls for', 'necessitates'],
  required: ['demanded', 'needed', 'necessary', 'mandatory'],
  achieve: ['attain', 'reach', 'accomplish', 'secure'],
  achieves: ['attains', 'reaches', 'accomplishes', 'secures'],
  achieved: ['attained', 'reached', 'accomplished', 'secured'],
  achieving: ['attaining', 'reaching', 'accomplishing', 'securing'],
  create: ['build', 'develop', 'generate', 'craft'],
  creates: ['builds', 'develops', 'generates', 'crafts'],
  created: ['built', 'developed', 'generated', 'crafted'],
  creating: ['building', 'developing', 'generating', 'crafting'],
  show: ['demonstrate', 'illustrate', 'reveal', 'indicate'],
  shows: ['demonstrates', 'illustrates', 'reveals', 'indicates'],
  showed: ['demonstrated', 'illustrated', 'revealed', 'indicated'],
  shown: ['demonstrated', 'illustrated', 'revealed', 'indicated'],
  provide: ['offer', 'supply', 'deliver', 'furnish'],
  provides: ['offers', 'supplies', 'delivers', 'furnishes'],
  provided: ['offered', 'supplied', 'delivered', 'furnished'],
  providing: ['offering', 'supplying', 'delivering', 'furnishing'],
  increase: ['expand', 'raise', 'grow', 'amplify'],
  increases: ['expands', 'raises', 'grows', 'amplifies'],
  increased: ['expanded', 'raised', 'grown', 'amplified'],
  reduce: ['decrease', 'lower', 'minimize', 'cut'],
  reduces: ['decreases', 'lowers', 'minimizes', 'cuts'],
  reduced: ['decreased', 'lowered', 'minimized', 'cut'],
  change: ['alter', 'shift', 'modify', 'adjust'],
  changes: ['alters', 'shifts', 'modifies', 'adjusts'],
  changed: ['altered', 'shifted', 'modified', 'adjusted'],
  changing: ['altering', 'shifting', 'modifying', 'adjusting'],
  save: ['conserve', 'preserve', 'spare', 'protect'],
  saves: ['conserves', 'preserves', 'spares', 'protects'],
  saved: ['conserved', 'preserved', 'spared', 'protected'],
  saving: ['conserving', 'preserving', 'sparing', 'protecting'],
  work: ['operate', 'function', 'collaborate', 'perform'],
  works: ['operates', 'functions', 'collaborates', 'performs'],
  working: ['operating', 'functioning', 'collaborating', 'laboring'],
  build: ['construct', 'assemble', 'develop', 'establish'],
  builds: ['constructs', 'assembles', 'develops', 'establishes'],
  allow: ['permit', 'enable', 'empower', 'let'],
  allows: ['permits', 'enables', 'empowers', 'lets'],
  ensure: ['guarantee', 'confirm', 'verify', 'secure'],
  ensures: ['guarantees', 'confirms', 'verifies', 'secures'],
  support: ['back', 'assist', 'reinforce', 'uphold'],
  supports: ['backs', 'assists', 'reinforces', 'upholds'],
  include: ['contain', 'encompass', 'incorporate', 'cover'],
  includes: ['contains', 'encompasses', 'incorporates', 'covers'],
  understand: ['comprehend', 'grasp', 'recognize', 'appreciate'],
  learn: ['acquire', 'master', 'study', 'discover'],
  write: ['compose', 'draft', 'author', 'produce'],
  read: ['review', 'peruse', 'study', 'examine'],
  find: ['locate', 'identify', 'discover', 'uncover'],
  give: ['offer', 'grant', 'deliver', 'present'],
  keep: ['maintain', 'retain', 'preserve', 'hold'],
  start: ['begin', 'launch', 'initiate', 'commence'],
  grow: ['expand', 'develop', 'flourish', 'advance'],
  develop: ['craft', 'build', 'design', 'formulate'],
  explain: ['clarify', 'describe', 'outline', 'detail'],
  compare: ['contrast', 'evaluate', 'weigh', 'match'],
  consider: ['weigh', 'review', 'contemplate', 'assess'],
  avoid: ['prevent', 'bypass', 'steer clear of', 'minimize'],
  protect: ['safeguard', 'defend', 'shield', 'secure'],
  complete: ['finish', 'conclude', 'finalize', 'accomplish'],
  deliver: ['supply', 'furnish', 'present', 'produce'],
  follow: ['observe', 'adhere to', 'track', 'pursue'],
  share: ['distribute', 'exchange', 'convey', 'publish'],
  move: ['shift', 'transfer', 'relocate', 'progress'],
  need: ['require', 'demand', 'seek', 'call for'],
  needs: ['requires', 'demands', 'seeks', 'calls for'],
  want: ['desire', 'seek', 'aim', 'wish'],
  think: ['believe', 'consider', 'assume', 'view'],
  seem: ['appear', 'look', 'tend', 'prove'],
  become: ['grow', 'turn', 'evolve', 'emerge'],
  bring: ['carry', 'introduce', 'deliver', 'yield'],
  take: ['adopt', 'capture', 'assume', 'grasp'],
  lead: ['guide', 'direct', 'steer', 'drive'],
  check: ['verify', 'inspect', 'audit', 'review'],
  fix: ['resolve', 'correct', 'repair', 'remedy'],
  choose: ['select', 'pick', 'opt for', 'favor'],
  explore: ['examine', 'investigate', 'study', 'probe'],
  explores: ['examines', 'investigates', 'studies', 'probes'],
  inside: ['within', 'throughout', 'amid'],
  across: ['throughout', 'spanning', 'among'],
  worldwide: ['globally', 'internationally', 'around the globe'],
  quick: ['swift', 'rapid', 'agile', 'brisk'],
  jumps: ['leaps', 'bounds', 'vaults', 'springs'],
  jump: ['leap', 'bound', 'vault', 'spring'],
  brown: ['chestnut', 'russet', 'amber'],
  announced: ['unveiled', 'introduced', 'revealed', 'launched'],
  published: ['released', 'issued', 'shared', 'authored'],
  comprehensive: ['thorough', 'detailed', 'extensive', 'broad'],
  report: ['study', 'analysis', 'summary', 'briefing'],
  showing: ['indicating', 'revealing', 'demonstrating', 'confirming'],
  nearly: ['almost', 'roughly', 'approximately', 'close to'],
  generation: ['production', 'output', 'supply', 'creation'],
  traditional: ['conventional', 'established', 'older', 'classic'],
  features: ['offers', 'includes', 'boasts', 'integrates'],
  display: ['screen', 'panel', 'monitor', 'interface'],
  processor: ['chip', 'chipset', 'engine', 'CPU'],
  endurance: ['longevity', 'life', 'runtime', 'stamina'],
  battery: ['power', 'charge', 'cell'],
  daily: ['everyday', 'routine', 'regular'],
  photography: ['photos', 'imaging', 'camera use', 'pictures'],
  researchers: ['scientists', 'analysts', 'scholars', 'investigators'],
  power: ['energy', 'electricity', 'output'],
  electricity: ['power', 'electrical output', 'energy'],
  developing: ['emerging', 'growing', 'industrializing'],
  nations: ['countries', 'economies', 'states'],
  clean: ['renewable', 'green', 'sustainable', 'eco-friendly'],
  plants: ['stations', 'facilities', 'units', 'generators'],
  foundation: ['cornerstone', 'basis', 'bedrock', 'pillar'],
  personal: ['individual', 'private', 'self'],
  social: ['community', 'collective', 'societal'],
  progress: ['advancement', 'improvement', 'development', 'growth'],
  practice: ['rehearse', 'train', 'exercise', 'apply'],
  solve: ['resolve', 'address', 'overcome', 'tackle'],
  regular: ['consistent', 'routine', 'steady', 'frequent'],
  exercise: ['workouts', 'activity', 'training', 'movement'],
  strengthens: ['fortifies', 'supports', 'improves', 'reinforces'],
  boosts: ['lifts', 'elevates', 'enhances', 'raises'],
  explainable: ['clear', 'transparent', 'understandable'],
  sacrificing: ['compromising', 'losing', 'undermining', 'diminishing'],

  // Nouns
  companies: ['firms', 'enterprises', 'businesses', 'corporations'],
  company: ['firm', 'enterprise', 'business', 'corporation'],
  organizations: ['institutions', 'enterprises', 'agencies', 'groups'],
  organization: ['institution', 'enterprise', 'agency', 'group'],
  businesses: ['enterprises', 'ventures', 'firms', 'companies'],
  business: ['enterprise', 'venture', 'firm', 'company'],
  workplace: ['office', 'workspace', 'work environment', 'setting'],
  tasks: ['duties', 'assignments', 'activities', 'jobs'],
  task: ['duty', 'assignment', 'activity', 'job'],
  productivity: ['efficiency', 'output', 'effectiveness', 'performance'],
  students: ['learners', 'pupils', 'scholars', 'attendees'],
  student: ['learner', 'pupil', 'scholar'],
  professionals: ['practitioners', 'specialists', 'experts', 'workers'],
  professional: ['practitioner', 'specialist', 'expert'],
  tools: ['utilities', 'instruments', 'platforms', 'resources'],
  tool: ['utility', 'instrument', 'platform', 'resource'],
  projects: ['initiatives', 'assignments', 'undertakings', 'programs'],
  project: ['initiative', 'assignment', 'undertaking', 'program'],
  data: ['information', 'figures', 'records', 'metrics'],
  decisions: ['choices', 'judgments', 'conclusions', 'determinations'],
  decision: ['choice', 'judgment', 'conclusion', 'determination'],
  technology: ['innovation', 'automation', 'modernization', 'computing'],
  training: ['coaching', 'instruction', 'education', 'preparation'],
  guidelines: ['standards', 'policies', 'rules', 'frameworks'],
  guideline: ['standard', 'policy', 'rule', 'framework'],
  people: ['individuals', 'users', 'members', 'folks'],
  results: ['outcomes', 'findings', 'outputs', 'effects'],
  result: ['outcome', 'finding', 'output', 'effect'],
  quality: ['caliber', 'excellence', 'standard', 'integrity'],
  problems: ['issues', 'challenges', 'obstacles', 'difficulties'],
  problem: ['issue', 'challenge', 'obstacle', 'difficulty'],
  solutions: ['remedies', 'approaches', 'answers', 'resolutions'],
  solution: ['remedy', 'approach', 'answer', 'resolution'],
  benefits: ['advantages', 'gains', 'perks', 'upsides'],
  benefit: ['advantage', 'gain', 'perk', 'upside'],
  process: ['procedure', 'workflow', 'method', 'approach'],
  processes: ['procedures', 'workflows', 'methods', 'approaches'],
  method: ['approach', 'technique', 'strategy', 'practice'],
  methods: ['approaches', 'techniques', 'strategies', 'practices'],
  system: ['framework', 'platform', 'structure', 'setup'],
  systems: ['frameworks', 'platforms', 'structures', 'setups'],
  users: ['customers', 'readers', 'clients', 'operators'],
  user: ['customer', 'reader', 'client', 'operator'],
  time: ['hours', 'duration', 'schedule', 'period'],
  money: ['funds', 'capital', 'budget', 'expenses'],
  costs: ['expenses', 'prices', 'charges', 'fees'],
  study: ['research', 'analysis', 'review', 'survey'],
  studies: ['analyses', 'reviews', 'surveys', 'investigations'],
  research: ['investigation', 'analysis', 'inquiry', 'examination'],
  information: ['details', 'insights', 'facts', 'knowledge'],
  idea: ['concept', 'notion', 'thought', 'proposal'],
  ideas: ['concepts', 'notions', 'thoughts', 'proposals'],
  goal: ['objective', 'target', 'aim', 'purpose'],
  goals: ['objectives', 'targets', 'aims', 'purposes'],
  way: ['manner', 'route', 'method', 'path'],
  ways: ['manners', 'routes', 'methods', 'paths'],
  team: ['group', 'squad', 'unit', 'crew'],
  teams: ['groups', 'units', 'crews', 'departments'],
  world: ['globe', 'society', 'era', 'landscape'],
  life: ['routine', 'daily living', 'experience'],
  devices: ['gadgets', 'machines', 'screens', 'hardware'],
  device: ['gadget', 'machine', 'screen', 'instrument'],
  files: ['documents', 'records', 'items', 'assets'],
  file: ['document', 'record', 'item', 'asset'],
  content: ['material', 'copy', 'writing', 'substance'],
  text: ['copy', 'writing', 'passage', 'script'],
  level: ['degree', 'tier', 'extent', 'scale'],
  number: ['figure', 'count', 'total', 'quantity'],
  impact: ['effect', 'influence', 'consequence', 'reach'],
  growth: ['expansion', 'progress', 'advancement', 'development'],
  skill: ['ability', 'competence', 'craft', 'talent'],
  skills: ['abilities', 'competencies', 'talents', 'capabilities'],
  value: ['worth', 'merit', 'utility', 'importance'],
  error: ['mistake', 'flaw', 'defect', 'fault'],
  errors: ['mistakes', 'flaws', 'defects', 'faults'],

  // Adjectives & adverbs
  important: ['vital', 'crucial', 'significant', 'essential'],
  modern: ['contemporary', 'current', 'present-day', 'updated'],
  rapidly: ['swiftly', 'quickly', 'speedily', 'steadily'],
  quickly: ['swiftly', 'rapidly', 'promptly', 'briskly'],
  faster: ['more swiftly', 'more rapidly', 'sooner', 'more briskly'],
  fast: ['rapid', 'swift', 'prompt', 'brisk'],
  better: ['stronger', 'improved', 'superior', 'sharper'],
  good: ['solid', 'effective', 'strong', 'favorable'],
  great: ['remarkable', 'notable', 'excellent', 'impressive'],
  large: ['extensive', 'substantial', 'vast', 'broad'],
  big: ['major', 'substantial', 'considerable', 'sizable'],
  small: ['compact', 'modest', 'minor', 'slim'],
  many: ['numerous', 'several', 'multiple', 'various'],
  several: ['various', 'multiple', 'numerous', 'diverse'],
  different: ['distinct', 'varied', 'diverse', 'alternative'],
  simple: ['straightforward', 'clear', 'uncomplicated', 'concise'],
  easy: ['effortless', 'straightforward', 'accessible', 'smooth'],
  hard: ['challenging', 'demanding', 'tough', 'rigorous'],
  difficult: ['challenging', 'demanding', 'complex', 'tricky'],
  new: ['fresh', 'novel', 'recent', 'emerging'],
  old: ['legacy', 'prior', 'traditional', 'earlier'],
  common: ['frequent', 'typical', 'widespread', 'familiar'],
  popular: ['widely used', 'favored', 'preferred', 'well-liked'],
  effective: ['efficient', 'productive', 'capable', 'potent'],
  efficient: ['streamlined', 'productive', 'capable', 'effective'],
  reliable: ['dependable', 'trustworthy', 'consistent', 'steady'],
  clear: ['transparent', 'explicit', 'lucid', 'plain'],
  proper: ['appropriate', 'suitable', 'adequate', 'sound'],
  overall: ['total', 'broad', 'general', 'collective'],
  repetitive: ['routine', 'recurring', 'cyclical', 'mundane'],
  digital: ['online', 'electronic', 'virtual', 'computerized'],
  valuable: ['useful', 'meaningful', 'worthwhile', 'practical'],
  essential: ['crucial', 'indispensable', 'vital', 'necessary'],
  critical: ['crucial', 'pivotal', 'decisive', 'vital'],
  key: ['central', 'primary', 'core', 'principal'],
  main: ['primary', 'chief', 'principal', 'core'],
  major: ['significant', 'primary', 'notable', 'substantial'],
  high: ['elevated', 'strong', 'upper', 'substantial'],
  low: ['modest', 'minimal', 'reduced', 'lower'],
  true: ['accurate', 'genuine', 'factual', 'valid'],
  real: ['actual', 'genuine', 'authentic', 'practical'],
  unique: ['distinctive', 'original', 'singular', 'one-of-a-kind'],
  strong: ['robust', 'firm', 'powerful', 'solid'],
  useful: ['practical', 'helpful', 'handy', 'beneficial'],
  helpful: ['useful', 'supportive', 'beneficial', 'practical'],
  significant: ['meaningful', 'notable', 'substantial', 'major'],
  accurate: ['precise', 'exact', 'correct', 'reliable'],
  certain: ['specific', 'particular', 'definite', 'assured'],
  possible: ['feasible', 'achievable', 'viable', 'potential'],
  global: ['worldwide', 'international', 'universal'],
  however: ['nonetheless', 'nevertheless', 'conversely', 'yet'],
  therefore: ['consequently', 'thus', 'hence', 'accordingly'],
  moreover: ['furthermore', 'additionally', 'besides', 'likewise'],
  furthermore: ['moreover', 'additionally', 'also', 'besides'],
  additionally: ['moreover', 'furthermore', 'also', 'similarly'],
  also: ['likewise', 'similarly', 'additionally', 'further'],
  often: ['frequently', 'regularly', 'commonly', 'repeatedly'],
  always: ['consistently', 'invariably', 'continually', 'regularly'],
  usually: ['typically', 'generally', 'ordinarily', 'normally'],
  really: ['genuinely', 'truly', 'notably', 'especially'],
  very: ['highly', 'remarkably', 'especially', 'particularly'],
  actually: ['in fact', 'indeed', 'genuinely', 'truly'],
  simply: ['merely', 'just', 'purely', 'easily'],
  directly: ['immediately', 'straightforwardly', 'explicitly'],
  currently: ['presently', 'today', 'nowadays', 'at present'],
  especially: ['particularly', 'notably', 'chiefly', 'specifically'],
  clearly: ['evidently', 'plainly', 'distinctly', 'obviously'],
};

// Lightweight safe function-word / connector alternatives used only when
// breaking stubborn verbatim shingles that survived synonym/phrase passes.
const CONNECTOR_SWAPS: Record<string, string[]> = {
  and: ['as well as', 'plus', 'along with'],
  but: ['yet', 'whereas', 'though'],
  because: ['since', 'as', 'given'],
  while: ['whereas', 'even as', 'as'],
  when: ['whenever', 'once', 'as'],
  with: ['using', 'alongside', 'featuring'],
  without: ['lacking', 'absent', 'free of'],
  for: ['toward', 'supporting', 'aimed at'],
  in: ['within', 'inside', 'across'],
  from: ['out of', 'starting from'],
  through: ['via', 'by means of'],
  about: ['regarding', 'concerning'],
  that: ['which'],
  can: ['may', 'are able to', 'will'],
  will: ['shall', 'tends to', 'can'],
  must: ['need to', 'should', 'ought to'],
  should: ['ought to', 'needs to'],
  their: ['those', 'its', 'such'],
  these: ['such', 'those'],
  this: ['that', 'such a'],
  very: ['highly', 'notably', 'quite'],
  most: ['the majority of', 'nearly all'],
  many: ['numerous', 'countless', 'plenty of'],
  some: ['certain', 'several', 'select'],
  every: ['each', 'any given'],
  both: ['each of those', 'the pair of'],
};

const SENTENCE_LEAD_INS = [
  'In practice,',
  'Notably,',
  'From this perspective,',
  'Put simply,',
  'Specifically,',
  'Broadly speaking,',
  'In essence,',
  'Importantly,',
  'Ultimately,',
  'Overall,',
];

const SORTED_PHRASES = [...PHRASE_REPLACEMENTS].sort((a, b) => b[0].length - a[0].length);

function matchCase(source: string, replacement: string): string {
  if (!source || !replacement) return replacement;
  if (source === source.toUpperCase() && source.length > 1) {
    return replacement.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeToken(word: string): string {
  return word.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function tokenizeList(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function pickCandidate(
  candidates: string[],
  avoidTokens: Set<string>,
  seed: number,
  currentLower: string,
): string | null {
  if (candidates.length === 0) return null;
  const fresh = candidates.filter((c) => {
    const tokens = tokenizeList(c);
    if (tokens.length === 0) return false;
    return c.toLowerCase() !== currentLower && tokens.some((t) => !avoidTokens.has(t));
  });
  const pool = fresh.length > 0 ? fresh : candidates.filter((c) => c.toLowerCase() !== currentLower);
  if (pool.length === 0) return null;
  return pool[Math.abs(seed) % pool.length];
}

function buildAvoidTokenSet(referenceText: string): Set<string> {
  return new Set(tokenizeList(referenceText));
}

function splitIntoParagraphsAndSentences(text: string): string[][] {
  return text
    .split(/(\r?\n\s*\r?\n|\r?\n)/)
    .map((block) => {
      if (/^\r?\n/.test(block)) return [block];
      return block
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
    });
}

function applyPhrasePass(
  sentence: string,
  avoidTokens: Set<string>,
  seed: number,
  changes: RewriteChange[],
  maxReplacements: number,
): string {
  let out = sentence;
  let count = 0;

  for (let i = 0; i < SORTED_PHRASES.length; i++) {
    if (count >= maxReplacements) break;
    const [phrase, options] = SORTED_PHRASES[i];
    const rx = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'gi');
    out = out.replace(rx, (matched) => {
      if (count >= maxReplacements) return matched;
      const chosen = pickCandidate(options, avoidTokens, seed + i + count, matched.toLowerCase());
      if (!chosen) return matched;
      const formatted = matchCase(matched, chosen);
      changes.push({ from: matched, to: formatted, kind: 'phrase' });
      count++;
      return formatted;
    });
  }
  return out;
}

function applySynonymPass(
  sentence: string,
  avoidTokens: Set<string>,
  seed: number,
  strength: RewriteStrength,
  changes: RewriteChange[],
): string {
  const skipStride = strength === 'light' ? 3 : strength === 'balanced' ? 2 : 1;
  let contentIdx = 0;
  let wordCounter = 0;

  return sentence.replace(/\b([A-Za-z]{3,})\b/g, (raw) => {
    const lower = raw.toLowerCase();
    const candidates = SYNONYM_MAP[lower];
    if (!candidates) return raw;
    wordCounter++;
    // Skip replacing words that are NOT in referenceText when doing light/balanced pass,
    // unless we're in strong mode.
    const shouldConsider =
      strength === 'strong' || avoidTokens.size === 0 || avoidTokens.has(lower);
    if (!shouldConsider) return raw;
    if (contentIdx++ % skipStride !== 0 && !avoidTokens.has(lower)) return raw;

    const chosen = pickCandidate(candidates, avoidTokens, seed + wordCounter, lower);
    if (!chosen) return raw;
    const formatted = matchCase(raw, chosen);
    changes.push({ from: raw, to: formatted, kind: 'synonym' });
    return formatted;
  });
}

function restructureSentence(
  sentence: string,
  seed: number,
  changes: RewriteChange[],
): string {
  const trimmed = sentence.trim();
  const punctMatch = trimmed.match(/([.!?]+)$/);
  const punct = punctMatch ? punctMatch[1] : '.';
  const body = punctMatch ? trimmed.slice(0, -punct.length).trim() : trimmed;

  // 1. Flip subordinating opening clause: "Although X, Y." -> "Y, even though X."
  const subMatch = body.match(/^(Although|Though|While|Because|Since|When|Whenever|If)\s+([^,]+),\s+(.+)$/i);
  if (subMatch) {
    const conj = subMatch[1].toLowerCase();
    const first = subMatch[2].trim();
    const second = subMatch[3].trim();
    const newConj =
      conj === 'although' || conj === 'though'
        ? 'even though'
        : conj === 'because'
          ? 'since'
          : conj === 'when'
            ? 'whenever'
            : conj;
    const flippedFirst = first.charAt(0).toLowerCase() + first.slice(1);
    const flippedSecond = second.charAt(0).toUpperCase() + second.slice(1);
    const next = `${flippedSecond}, ${newConj} ${flippedFirst}${punct}`;
    changes.push({ from: trimmed, to: next, kind: 'structure' });
    return next;
  }

  // 2. Flip introductory transition word ("However, ..." -> "Still, ...")
  const leadMatch = body.match(/^(However|Moreover|Furthermore|Additionally|Therefore|Consequently|Thus|Meanwhile),\s+(.+)$/i);
  if (leadMatch) {
    const rest = leadMatch[2].trim();
    const alts = ['Nonetheless', 'In contrast', 'Still', 'Yet', 'Even so'];
    const posAlts = ['Likewise', 'Beyond that', 'Also', 'In addition', 'Similarly'];
    const resAlts = ['Accordingly', 'Hence', 'For that reason', 'As a consequence'];
    const lw = leadMatch[1].toLowerCase();
    const pool =
      lw === 'however'
        ? alts
        : lw === 'therefore' || lw === 'consequently' || lw === 'thus'
          ? resAlts
          : posAlts;
    const nextLead = pool[Math.abs(seed) % pool.length];
    const next = `${nextLead}, ${rest}${punct}`;
    changes.push({ from: leadMatch[1], to: nextLead, kind: 'structure' });
    return next;
  }

  // 3. Split long compound sentence at ", and " / ", but "
  const compMatch = body.match(/^(.{25,}),\s+(and|but)\s+(.{20,})$/i);
  if (compMatch) {
    const left = compMatch[1].trim();
    const joiner = compMatch[2].toLowerCase();
    const right = compMatch[3].trim();
    const rightCap = right.charAt(0).toUpperCase() + right.slice(1);
    const bridge = joiner === 'but' ? 'Yet' : 'Additionally';
    const next = `${left}. ${bridge}, ${rightCap.charAt(0).toLowerCase() + rightCap.slice(1)}${punct}`;
    changes.push({ from: `, ${compMatch[2]} `, to: `. ${bridge}, `, kind: 'structure' });
    return next;
  }

  return trimmed;
}

function getMatchedShingleSet(candidate: string, reference: string): { k: number; matched: Set<string> } {
  const pTokens = tokenizeList(candidate);
  if (pTokens.length === 0) return { k: 4, matched: new Set() };

  if (reference.trim()) {
    const rTokens = tokenizeList(reference);
    const k = Math.min(4, Math.max(2, Math.min(pTokens.length, rTokens.length)));
    const rSet = new Set<string>();
    if (rTokens.length < k) {
      rSet.add(rTokens.join(' '));
    } else {
      for (let i = 0; i <= rTokens.length - k; i++) {
        rSet.add(rTokens.slice(i, i + k).join(' '));
      }
    }
    const matched = new Set<string>();
    for (let i = 0; i <= pTokens.length - k; i++) {
      const sh = pTokens.slice(i, i + k).join(' ');
      if (rSet.has(sh)) matched.add(sh);
    }
    return { k, matched };
  }

  // Internal mode: find repeated shingles
  const k = Math.min(4, Math.max(2, pTokens.length));
  const counts = new Map<string, number>();
  for (let i = 0; i <= pTokens.length - k; i++) {
    const sh = pTokens.slice(i, i + k).join(' ');
    counts.set(sh, (counts.get(sh) || 0) + 1);
  }
  const matched = new Set<string>();
  for (const [sh, c] of counts) {
    if (c > 1) matched.add(sh);
  }
  return { k, matched };
}

/**
 * Surgically breaks any surviving overlapping k-grams inside a text string by:
 * 1) swapping remaining synonym/connector words sitting inside matched runs,
 * 2) adding concise natural transitions/clarifiers when verbatim rare words still overlap.
 */
function disruptRemainingMatches(
  text: string,
  referenceText: string,
  targetMaxPct: number,
  seed: number,
  changes: RewriteChange[],
): string {
  let current = text;
  const avoidTokens = referenceText.trim() ? buildAvoidTokenSet(referenceText) : new Set<string>();

  for (let round = 0; round < 6; round++) {
    const sim = checkSimilarity(current, referenceText);
    if (sim.similarityPct <= targetMaxPct) break;

    const { k, matched } = getMatchedShingleSet(current, referenceText);
    if (matched.size === 0) break;

    const tokenMatches = Array.from(current.matchAll(/[A-Za-z0-9'-]+/g));
    const normTokens = tokenMatches.map((m) => normalizeToken(m[0]));

    // Identify indices sitting inside matched k-grams (in internal mode, only disrupt 2nd+ occurrences!)
    const indicesToBreak = new Set<number>();
    const seenInternal = new Set<string>();

    for (let i = 0; i <= normTokens.length - k; i++) {
      const sh = normTokens.slice(i, i + k).join(' ');
      if (!matched.has(sh)) continue;
      if (!referenceText.trim()) {
        if (!seenInternal.has(sh)) {
          seenInternal.add(sh);
          continue; // keep the first occurrence intact
        }
      }
      // Prefer mutating an interior token (i+1 or i+2) to break up to k shingles at once!
      const pivot = i + Math.floor(k / 2);
      indicesToBreak.add(pivot);
    }

    if (indicesToBreak.size === 0) break;

    // Replace from right to left so string offsets stay valid
    const sortedIndices = Array.from(indicesToBreak).sort((a, b) => b - a);
    let lastPos = current.length + 100;
    let madeEdit = false;

    for (const idx of sortedIndices) {
      const m = tokenMatches[idx];
      if (!m || m.index === undefined) continue;
      const start = m.index;
      const end = start + m[0].length;
      if (end > lastPos) continue;
      lastPos = start;

      const raw = m[0];
      const lower = raw.toLowerCase();

      // Priority 1: Content synonym
      const synPool = SYNONYM_MAP[lower];
      if (synPool) {
        const chosen = pickCandidate(synPool, avoidTokens, seed + round + idx, lower);
        if (chosen) {
          const replacement = matchCase(raw, chosen);
          current = current.slice(0, start) + replacement + current.slice(end);
          changes.push({ from: raw, to: replacement, kind: 'synonym' });
          madeEdit = true;
          continue;
        }
      }

      // Priority 2: Safe connector/function-word alternative
      const connPool = CONNECTOR_SWAPS[lower];
      if (connPool) {
        const chosen = pickCandidate(connPool, avoidTokens, seed + round + idx, lower);
        if (chosen) {
          const replacement = matchCase(raw, chosen);
          current = current.slice(0, start) + replacement + current.slice(end);
          changes.push({ from: raw, to: replacement, kind: 'connector' });
          madeEdit = true;
          continue;
        }
      }

      // Priority 3: Insert brief natural clarifier only when spaced apart from prior insertions
      if (round >= 1) {
        const fillers = [
          'in practice,',
          'notably,',
          'specifically,',
          'in essence,',
          'generally,',
          'typically,',
          'broadly,',
          'indeed,',
        ];
        const filler = fillers[Math.abs(seed + round + idx) % fillers.length];
        const nearby = current.slice(Math.max(0, start - 32), Math.min(current.length, end + 18)).toLowerCase();
        const hasNearbyCommaFiller = fillers.some((f) => nearby.includes(f));
        if (!hasNearbyCommaFiller) {
          const isSentenceStart = start === 0 || /[.!?]\s+$/.test(current.slice(0, start));
          const insert = isSentenceStart
            ? `${filler.charAt(0).toUpperCase() + filler.slice(1)} ${raw.charAt(0).toLowerCase() + raw.slice(1)}`
            : `${raw}, ${filler}`;
          current = current.slice(0, start) + insert + current.slice(end);
          changes.push({ from: raw, to: insert, kind: 'connector' });
          madeEdit = true;
        }
      }
    }

    if (!madeEdit && round >= 2) {
      // Final safety step: prepend at most ONE varied lead-in phrase to stubborn sentences
      const sentences = current.split(/(?<=[.!?])\s+/);
      const updated = sentences.map((s, si) => {
        const { matched: sm } = getMatchedShingleSet(s, referenceText);
        if (sm.size === 0 || s.length < 15) return s;
        const alreadyHasLead = SENTENCE_LEAD_INS.some((l) =>
          s.toLowerCase().startsWith(l.toLowerCase()),
        );
        if (alreadyHasLead) return s;
        const lead = SENTENCE_LEAD_INS[Math.abs(seed + round + si) % SENTENCE_LEAD_INS.length];
        const lowered = s.charAt(0).toLowerCase() + s.slice(1);
        changes.push({ from: s.slice(0, Math.min(20, s.length)), to: `${lead} ${lowered.slice(0, 20)}`, kind: 'structure' });
        return `${lead} ${lowered}`;
      });
      const joined = updated.join(' ');
      if (joined === current) break;
      current = joined;
    }
  }

  return current;
}

function cleanSpacingAndPunctuation(text: string): string {
  return text
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])([,;:])+/g, '$1')
    .replace(/,\s*\./g, '.')
    .replace(/(^|\n\s*|(?<=[.!?])\s+)([a-z])/g, (_, pre: string, ch: string) => pre + ch.toUpperCase())
    .trim();
}

export function buildMatchSegments(text: string, referenceText: string): TextSegment[] {
  if (!text) return [];
  const tokenMatches = Array.from(text.matchAll(/[A-Za-z0-9'-]+/g));
  if (tokenMatches.length === 0) return [{ text, matched: false }];

  const { k, matched } = getMatchedShingleSet(text, referenceText);
  if (matched.size === 0) return [{ text, matched: false }];

  const normTokens = tokenMatches.map((m) => normalizeToken(m[0]));
  const matchedIndices = new Set<number>();
  const seenInternal = new Set<string>();

  for (let i = 0; i <= normTokens.length - k; i++) {
    const sh = normTokens.slice(i, i + k).join(' ');
    if (!matched.has(sh)) continue;
    if (!referenceText.trim()) {
      if (!seenInternal.has(sh)) {
        seenInternal.add(sh);
        continue;
      }
    }
    for (let j = i; j < i + k; j++) matchedIndices.add(j);
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (let i = 0; i < tokenMatches.length; i++) {
    const m = tokenMatches[i];
    const start = m.index ?? 0;
    const end = start + m[0].length;
    if (start > cursor) {
      const gap = text.slice(cursor, start);
      const bridgeMatched = matchedIndices.has(i - 1) && matchedIndices.has(i) && /^\s+$/.test(gap);
      segments.push({ text: gap, matched: bridgeMatched });
    }
    segments.push({ text: m[0], matched: matchedIndices.has(i) });
    cursor = end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), matched: false });
  }
  return segments;
}

export function buildRewrittenSegments(
  originalText: string,
  rewrittenText: string,
  referenceText: string,
): TextSegment[] {
  const origWords = new Set(tokenizeList(originalText));
  const matchSegs = buildMatchSegments(rewrittenText, referenceText);
  const out: TextSegment[] = [];
  for (const seg of matchSegs) {
    const norm = normalizeToken(seg.text);
    const isWord = norm.length > 0;
    const changed = isWord && !origWords.has(norm);
    out.push({
      text: seg.text,
      changed,
      stillMatched: Boolean(seg.matched),
    });
  }
  return out;
}

/**
 * Checks similarity of `primaryText` against `referenceText` (or internal repetition
 * when `referenceText` is blank) and automatically rewrites the text across multiple
 * passes to reduce measured plagiarism below `targetMaxPct` (default: 9%, i.e., < 10%).
 */
export function removePlagiarismByRewriting(
  primaryText: string,
  referenceText = '',
  options: PlagiarismRewriteOptions = {},
): PlagiarismRewriteResult {
  const strength: RewriteStrength = options.strength ?? 'balanced';
  const targetMaxPct = Math.max(0, Math.min(50, Math.round(options.targetMaxPct ?? 9)));
  const seed = options.variationSeed ?? 0;

  const before = checkSimilarity(primaryText, referenceText);
  const originalSegments = buildMatchSegments(primaryText, referenceText);

  if (!primaryText.trim()) {
    return {
      originalText: primaryText,
      rewrittenText: primaryText,
      before,
      after: before,
      targetMaxPct,
      achievedUnderTarget: true,
      reductionPct: 0,
      passesUsed: 0,
      changes: [],
      originalSegments: [],
      rewrittenSegments: [],
    };
  }

  const avoidTokens = referenceText.trim() ? buildAvoidTokenSet(referenceText) : new Set<string>();
  const changes: RewriteChange[] = [];
  let passesUsed = 0;

  // Pass 1: Phrase & synonym paraphrasing
  const blocks = splitIntoParagraphsAndSentences(primaryText);
  const seenInternalSentences = new Set<string>();

  let current = blocks
    .map((sentences, bi) => {
      if (sentences.length === 1 && /^\r?\n/.test(sentences[0])) return sentences[0];
      return sentences
        .map((sentence, si) => {
          const normSent = sentence.toLowerCase().replace(/\s+/g, ' ').trim();
          const isInternalDup = !referenceText.trim() && seenInternalSentences.has(normSent);
          seenInternalSentences.add(normSent);

          // In internal mode, leave unique first occurrences untouched unless strong mode is requested.
          if (!referenceText.trim() && !isInternalDup && strength !== 'strong') {
            return sentence;
          }

          let next = applyPhrasePass(
            sentence,
            avoidTokens,
            seed + bi * 7 + si * 3,
            changes,
            strength === 'light' ? 2 : strength === 'balanced' ? 8 : 20,
          );
          next = applySynonymPass(next, avoidTokens, seed + bi * 5 + si * 11, strength, changes);
          if (strength === 'strong' || isInternalDup) {
            next = restructureSentence(next, seed + si, changes);
          }
          return next;
        })
        .join(' ');
    })
    .join('');

  current = cleanSpacingAndPunctuation(current);
  passesUsed = 1;

  let after = checkSimilarity(current, referenceText);

  // Pass 2: Sentence structure variation on still-matching sentences if still above target
  if (after.similarityPct > targetMaxPct) {
    passesUsed = 2;
    const p2Blocks = splitIntoParagraphsAndSentences(current);
    const seenP2 = new Set<string>();
    current = p2Blocks
      .map((sentences) => {
        if (sentences.length === 1 && /^\r?\n/.test(sentences[0])) return sentences[0];
        return sentences
          .map((sentence, si) => {
            const normSent = sentence.toLowerCase().replace(/\s+/g, ' ').trim();
            const isInternalDup = !referenceText.trim() && seenP2.has(normSent);
            seenP2.add(normSent);
            const { matched } = getMatchedShingleSet(sentence, referenceText);
            if (!isInternalDup && matched.size === 0) return sentence;
            let next = applyPhrasePass(sentence, avoidTokens, seed + si + 19, changes, 25);
            next = applySynonymPass(next, avoidTokens, seed + si + 23, 'strong', changes);
            next = restructureSentence(next, seed + si + 29, changes);
            return next;
          })
          .join(' ');
      })
      .join('');
    current = cleanSpacingAndPunctuation(current);
    after = checkSimilarity(current, referenceText);
  }

  // Pass 3+: Targeted n-gram disruptor until similarity <= targetMaxPct (default < 10%)
  if (after.similarityPct > targetMaxPct) {
    passesUsed = 3;
    current = disruptRemainingMatches(current, referenceText, targetMaxPct, seed + 41, changes);
    current = cleanSpacingAndPunctuation(current);
    after = checkSimilarity(current, referenceText);
  }

  // Deduplicate identical change logs & cap list for clean UI rendering
  const seenChange = new Set<string>();
  const uniqueChanges: RewriteChange[] = [];
  for (const ch of changes) {
    const key = `${ch.kind}:${ch.from.toLowerCase()}=>${ch.to.toLowerCase()}`;
    if (seenChange.has(key) || ch.from.toLowerCase() === ch.to.toLowerCase()) continue;
    seenChange.add(key);
    uniqueChanges.push(ch);
  }

  const rewrittenSegments = buildRewrittenSegments(primaryText, current, referenceText);
  const reductionPct = Math.max(0, before.similarityPct - after.similarityPct);

  return {
    originalText: primaryText,
    rewrittenText: current,
    before,
    after,
    targetMaxPct,
    achievedUnderTarget: after.similarityPct <= targetMaxPct,
    reductionPct,
    passesUsed,
    changes: uniqueChanges,
    originalSegments,
    rewrittenSegments,
  };
}
