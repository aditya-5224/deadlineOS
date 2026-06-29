export interface TopicMetadata {
  primaryDomain: string;
  subdomain: string;
  businessFunction: string;
  technologyStack: string;
  confidence: number;
  reason: string;
  matchedKeywords: string[];
  domain?: string;
  tags?: string[];
  entities?: string[];
  technologies?: string[];
  business_area?: string;
  primary_topic?: string;
}

export function classifyDocumentTopic(docName: string, content: string): TopicMetadata {
  const nameLower = docName.toLowerCase();
  const contentLower = content.toLowerCase();

  // 1. Keyword Extraction
  const keywordsMatched: string[] = [];
  const allKeywords = [
    'stripe', 'billing', 'payment', 'transaction', 'subscription', 'webhook', 'checkout', 'merchant', 'currency', 'usd', 'price', 'plan', 'intent', 'pci',
    'postgres', 'postgresql', 'database', 'migration', 'drizzle', 'orm', 'schema', 'table', 'sql', 'query', 'rollback', 'backup', 'atomic',
    'aws', 'terraform', 'networking', 'cloud', 'deployment', 'ci/cd', 'docker', 'kubernetes', 'pipeline', 'github actions', 'secret',
    'kafka', 'redis', 'security', 'approval', 'jira', 'email', 'compliance', 'failure', 'grace period'
  ];

  allKeywords.forEach(kw => {
    if (contentLower.includes(kw) || nameLower.includes(kw)) {
      keywordsMatched.push(kw);
    }
  });

  // 2. Named Entity Detection (e.g., Stripe, AWS, Kafka, Redis, specific services or documents)
  const entities: string[] = [];
  if (contentLower.includes('stripe') || nameLower.includes('stripe')) entities.push('Stripe');
  if (contentLower.includes('postgres') || nameLower.includes('postgres') || contentLower.includes('postgresql')) entities.push('PostgreSQL');
  if (contentLower.includes('aws') || nameLower.includes('aws')) entities.push('AWS');
  if (contentLower.includes('kafka') || nameLower.includes('kafka')) entities.push('Kafka');
  if (contentLower.includes('redis') || nameLower.includes('redis')) entities.push('Redis');
  if (contentLower.includes('drizzle') || nameLower.includes('drizzle')) entities.push('Drizzle ORM');
  if (contentLower.includes('jira') || nameLower.includes('jira')) entities.push('Jira Ticket System');
  if (contentLower.includes('pci') || contentLower.includes('compliance')) entities.push('PCI Compliance Board');

  // 3. Technology Detection
  const technologies: string[] = [];
  if (contentLower.includes('stripe')) technologies.push('Stripe SDK', 'Payment Intents API');
  if (contentLower.includes('postgres') || contentLower.includes('postgresql')) technologies.push('PostgreSQL Server');
  if (contentLower.includes('drizzle')) technologies.push('Drizzle ORM');
  if (contentLower.includes('terraform')) technologies.push('Terraform IAC');
  if (contentLower.includes('github actions') || contentLower.includes('pipeline')) technologies.push('GitHub Actions CI/CD');
  if (contentLower.includes('kafka')) technologies.push('Apache Kafka Broker');
  if (contentLower.includes('redis')) technologies.push('Redis Cache & Queue');
  if (contentLower.includes('docker')) technologies.push('Docker Containerization');

  // 4. Domain Detection
  let domain = 'Operational SOP & Technical Documentation';
  if (keywordsMatched.some(k => ['stripe', 'billing', 'payment', 'subscription', 'webhook', 'intent', 'checkout', 'pci'].includes(k))) {
    domain = 'Payment Engineering';
  } else if (keywordsMatched.some(k => ['postgres', 'postgresql', 'database', 'migration', 'drizzle', 'orm', 'schema', 'table', 'sql'].includes(k))) {
    domain = 'Database Infrastructure';
  } else if (keywordsMatched.some(k => ['aws', 'terraform', 'cloud', 'deployment', 'ci/cd', 'docker', 'kubernetes'].includes(k))) {
    domain = 'Cloud Infrastructure & DevOps';
  }

  // 5. Business Area Detection
  let business_area = 'General Backend Operations';
  if (domain === 'Payment Engineering') {
    if (contentLower.includes('webhook')) {
      business_area = 'Webhook Processing';
    } else if (contentLower.includes('subscription') || contentLower.includes('billing')) {
      business_area = 'Subscription Billing';
    } else if (contentLower.includes('pci') || contentLower.includes('security')) {
      business_area = 'PCI Compliance';
    } else {
      business_area = 'Billing Platform Migration';
    }
  } else if (domain === 'Database Infrastructure') {
    business_area = 'Database Operations & Persistence';
  } else if (domain === 'Cloud Infrastructure & DevOps') {
    business_area = 'Continuous Integration & Infrastructure';
  }

  // 6. Topic Generator (V2 content-driven topics)
  let primary_topic = 'Standard Engineering Operations';
  if (domain === 'Payment Engineering') {
    if (contentLower.includes('intent')) {
      primary_topic = 'Payment Intents';
    } else if (contentLower.includes('webhook')) {
      primary_topic = 'Webhook Processing';
    } else if (contentLower.includes('subscription') || contentLower.includes('plan')) {
      primary_topic = 'Subscription Billing';
    } else if (contentLower.includes('pci') || contentLower.includes('compliance')) {
      primary_topic = 'PCI Compliance';
    } else {
      primary_topic = 'Payment Architecture';
    }
  } else if (domain === 'Database Infrastructure') {
    if (contentLower.includes('migration') || contentLower.includes('schema')) {
      primary_topic = 'Database Schema & Migration';
    } else if (contentLower.includes('rollback') || contentLower.includes('backup')) {
      primary_topic = 'Database High Availability & Rollback';
    } else {
      primary_topic = 'PostgreSQL Operations';
    }
  } else if (domain === 'Cloud Infrastructure & DevOps') {
    if (contentLower.includes('terraform')) {
      primary_topic = 'Terraform Infrastructure Provisioning';
    } else {
      primary_topic = 'CI/CD Pipelines';
    }
  }

  // Let's decide Primary Domain based on match density or key indicators
  let primaryDomain = domain;
  let subdomain = primary_topic;
  let businessFunction = business_area;
  let technologyStack = technologies.join(', ') || 'Backend';
  let reason = `Automatically classified as ${primary_topic} under ${domain} based on actual content and keyword indicators like: ${keywordsMatched.slice(0, 4).join(', ')}.`;
  let confidence = 80;

  if (keywordsMatched.includes('stripe')) {
    confidence = nameLower.includes('stripe') || nameLower.includes('billing') ? 98 : 90;
  } else if (keywordsMatched.includes('postgres') || keywordsMatched.includes('drizzle')) {
    confidence = nameLower.includes('postgres') || nameLower.includes('drizzle') || nameLower.includes('migration') ? 98 : 90;
  }

  // Deduplicate matched keywords
  const matchedKeywords = Array.from(new Set(keywordsMatched)).slice(0, 10);
  const tags = matchedKeywords.map(k => k.charAt(0).toUpperCase() + k.slice(1));

  return {
    primaryDomain,
    subdomain,
    businessFunction,
    technologyStack,
    confidence,
    reason,
    matchedKeywords,
    domain,
    tags,
    entities,
    technologies,
    business_area,
    primary_topic
  };
}
