// src/lib/inference/index.ts
/**
 * Inference Engine Exports
 */

export { InferenceEngine } from './inferenceEngine';
export { QueryParser } from './queryParser';
export { PatternMatcher } from './patternMatcher';
export { ForwardChainer } from './forwardChainer';

export {
  INFERENCE_RULES,
  findMatchingRules,
  getRulesByType,
  getRulesForAct,
} from './ruleDefinitions';

export type {
  // Knowledge Base Types
  LegalAct,
  LegalSection,
  Judgement,
  LimitationPeriod,
  CourtJurisdiction,
  LegalProcedure,
  ProcedureStep,

  // Inference Rule Types
  InferenceRule,
  RuleType,
  RuleCondition,
  RuleAction,

  // Query & Processing Types
  ParsedQuery,
  QueryIntent,
  EntityExtraction,

  // Inference Result Types
  InferenceResult,
  DerivedFact,
  ReasoningStep,
  Citation,

  // Matching & Scoring
  MatchScore,
  MatchReason,

  // Proof Tree Types
  ProofNode,
  Evidence,
} from './types';
