// src/lib/inference/types.ts

/**
 * Inference Engine Types - Aligned with Supabase Schema
 */

// ─── Knowledge Base Types ───

export interface LegalAct {
  id: number;
  name: string;
  short_name: string;
  year: number;
  type: 'central' | 'state' | 'subordinate';
  practice_area: string;
  jurisdiction: string;
  is_repealed: boolean;
}

export interface LegalSection {
  id: number;
  act_id: number;
  chapter_id: number | null;
  number: string;
  title: string;
  full_text: string;
  simplified_text: string | null;
  keywords: string[];
  act_name: string;
  act_short: string;
  practice_area: string;
  similarity?: number;
}

export interface Judgement {
  id: number;
  case_name: string;
  citation: string;
  court: string;
  year: number;
  holding: string;
  practice_area: string;
  keywords: string[];
}

export interface LimitationPeriod {
  id: number;
  cause_of_action: string;
  keywords: string[];
  period_days: number;
  period_description: string;
  act_section: string;
  practice_area: string;
}

export interface CourtJurisdiction {
  id: number;
  dispute_type: string;
  amount_min: number;
  amount_max: number | null;
  court: string;
  state: string;
  act_section: string;
}

export interface LegalProcedure {
  id: number;
  name: string;
  practice_area: string;
  steps: ProcedureStep[];
  typical_cost: string;
  typical_time: string;
  act_section: string;
}

export interface ProcedureStep {
  order: number;
  action: string;
  details?: string;
  time_required?: string;
}

// ─── Inference Rule Types ───

export interface InferenceRule {
  id: string;
  name: string;
  type: RuleType;
  condition: RuleCondition;
  action: RuleAction;
  precedence: number; // 0-100
  confidence: number; // 0-1
  applicableActs: string[];
  relatedSections: string[];
  examples: string[];
}

export type RuleType =
  | 'section_mapping'    // Query → Sections
  | 'limitation_period'  // Case type → Time limit
  | 'jurisdiction'       // Dispute amount → Court
  | 'procedure'          // Goal → Steps
  | 'case_law'          // Scenario → Relevant judgment
  | 'cross_reference';   // Section A → Section B

export interface RuleCondition {
  keywords: string[];                    // Must contain
  practice_area?: string;
  act_short?: string;
  amount_range?: [number, number];
  filters?: Record<string, any>;
}

export interface RuleAction {
  type: 'retrieve_sections' | 'calculate_period' | 'find_court' | 'suggest_procedure' | 'cite_precedent';
  params: Record<string, any>;
}

// ─── Query & Processing Types ───

export interface ParsedQuery {
  original: string;
  keywords: string[];
  intent: QueryIntent;
  extractedEntities: EntityExtraction;
  confidence: number;
}

export type QueryIntent =
  | 'retrieve_law'       // "What is the law on..."
  | 'calculate_limit'    // "What's the time limit for..."
  | 'find_court'         // "Where to file..."
  | 'suggest_procedure'  // "How to..."
  | 'check_precedent'    // "Has there been a case on..."
  | 'check_validity';    // "Is this valid...";

export interface EntityExtraction {
  action?: string;            // 'theft', 'defamation'
  object?: string;            // 'property', 'reputation'
  amount?: number;
  timeframe?: string;
  location?: string;
  entities: string[];
}

// ─── Inference Result Types ───

export interface InferenceResult {
  query: string;
  intent: QueryIntent;
  
  // Intermediate steps
  matchedRules: InferenceRule[];
  derivedFacts: DerivedFact[];
  
  // Results
  applicableSections: LegalSection[];
  relevantJudgements: Judgement[];
  limitationPeriod?: LimitationPeriod;
  jurisdictionalCourt?: CourtJurisdiction;
  suggestedProcedure?: LegalProcedure;
  
  // Explanation
  reasoning: ReasoningStep[];
  confidence: number;
  citations: Citation[];
  caveats: string[];
}

export interface DerivedFact {
  fact: string;
  derivedFrom: {
    ruleId: string;
    type: RuleType;
  };
  confidence: number;
  timestamp: Date;
}

export interface ReasoningStep {
  order: number;
  step: string;
  basis: 'rule' | 'rag' | 'calculation' | 'database';
  sources: string[];
}

export interface Citation {
  act_short: string;
  section_number: string;
  reference_type: 'principal' | 'supporting' | 'precedent';
  excerpt?: string;
}

// ─── Matching & Scoring ───

export interface MatchScore {
  itemId: number;
  itemType: 'section' | 'judgement' | 'procedure' | 'period';
  score: number;
  matches: MatchReason[];
}

export interface MatchReason {
  type: 'keyword' | 'semantic' | 'rule' | 'cross_reference';
  confidence: number;
  details: string;
}

// ─── Proof Tree (for backward chaining) ───

export interface ProofNode {
  goal: string;
  satisfied: boolean;
  rule?: InferenceRule;
  evidence: Evidence[];
  children: ProofNode[];
  confidence: number;
}

export interface Evidence {
  type: 'section' | 'judgement' | 'calculated' | 'procedural';
  id: number;
  content: string;
  strength: 'strong' | 'moderate' | 'weak';
}
