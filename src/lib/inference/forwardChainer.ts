// src/lib/inference/forwardChainer.ts
import {
  InferenceRule,
  DerivedFact,
  ParsedQuery,
  LegalSection,
  Judgement,
} from './types';
import { INFERENCE_RULES } from './ruleDefinitions';

/**
 * Forward Chaining Engine
 * Starts with known facts and applies rules to derive new facts
 */
export class ForwardChainer {
  private rules: InferenceRule[];
  private derivedFacts: Map<string, DerivedFact> = new Map();
  private appliedRules: Set<string> = new Set();
  private maxIterations: number = 10;
  private iterationCount: number = 0;

  constructor(rules: InferenceRule[] = INFERENCE_RULES) {
    this.rules = rules.sort((a, b) => b.precedence - a.precedence);
  }

  /**
   * Main inference method - derive facts from initial facts and rules
   */
  async infer(
    initialFacts: Map<string, any>,
    query: ParsedQuery
  ): Promise<DerivedFact[]> {
    console.log('[ForwardChainer] Starting inference with initial facts:', initialFacts.size);

    // Start with initial facts
    const workingMemory = new Map(initialFacts);

    // Iterate until no new facts are derived
    while (this.iterationCount < this.maxIterations) {
      this.iterationCount++;
      const previousSize = workingMemory.size;

      // Apply each rule to current facts
      for (const rule of this.rules) {
        const newFacts = this.applyRule(rule, workingMemory, query);

        // Add new facts to working memory
        for (const [factKey, factValue] of newFacts) {
          if (!workingMemory.has(factKey)) {
            workingMemory.set(factKey, factValue);
            this.appliedRules.add(rule.id);

            // Record derived fact
            this.derivedFacts.set(factKey, {
              fact: factKey,
              derivedFrom: {
                ruleId: rule.id,
                type: rule.type,
              },
              confidence: rule.confidence,
              timestamp: new Date(),
            });

            console.log(`[ForwardChainer] Iteration ${this.iterationCount}: Derived fact from ${rule.id}: ${factKey}`);
          }
        }
      }

      // Check if any new facts were derived
      if (workingMemory.size === previousSize) {
        console.log(`[ForwardChainer] Fixed point reached at iteration ${this.iterationCount}`);
        break;
      }
    }

    const results = Array.from(this.derivedFacts.values());
    console.log(`[ForwardChainer] Inference complete. Derived ${results.length} facts in ${this.iterationCount} iterations`);

    return results;
  }

  /**
   * Apply a single rule to current working memory
   */
  private applyRule(
    rule: InferenceRule,
    workingMemory: Map<string, any>,
    query: ParsedQuery
  ): Map<string, any> {
    const newFacts = new Map<string, any>();

    // Check if rule condition is satisfied
    if (!this.evaluateCondition(rule, workingMemory, query)) {
      return newFacts;
    }

    // Execute rule action
    const actionResult = this.executeAction(rule, workingMemory);

    for (const [key, value] of actionResult) {
      newFacts.set(key, value);
    }

    return newFacts;
  }

  /**
   * Evaluate if rule condition is satisfied
   */
  private evaluateCondition(
    rule: InferenceRule,
    workingMemory: Map<string, any>,
    query: ParsedQuery
  ): boolean {
    // Check keywords
    const hasKeywordMatch = rule.condition.keywords.length === 0 ||
      rule.condition.keywords.some((kw) =>
        query.keywords.some((qkw) =>
          qkw.toLowerCase().includes(kw.toLowerCase()) ||
          kw.toLowerCase().includes(qkw.toLowerCase())
        )
      );

    if (!hasKeywordMatch) return false;

    // Check practice area
    if (
      rule.condition.practice_area &&
      query.extractedEntities.entities.length > 0
    ) {
      // Check if practice area matches
      const practiceAreaMatches = this.detectPracticeArea(query.original) === rule.condition.practice_area;
      if (!practiceAreaMatches) return false;
    }

    // Check amount range if specified
    if (rule.condition.amount_range && query.extractedEntities.amount) {
      const [min, max] = rule.condition.amount_range;
      const amount = query.extractedEntities.amount;
      if (amount < min || amount > max) return false;
    }

    // Check custom filters
    if (rule.condition.filters) {
      for (const [key, expectedValue] of Object.entries(rule.condition.filters)) {
        const memoryValue = workingMemory.get(key);
        if (memoryValue !== expectedValue) return false;
      }
    }

    return true;
  }

  /**
   * Execute rule action and return new facts
   */
  private executeAction(
    rule: InferenceRule,
    workingMemory: Map<string, any>
  ): Map<string, any> {
    const newFacts = new Map<string, any>();

    switch (rule.action.type) {
      case 'retrieve_sections':
        newFacts.set('applicable_sections', rule.action.params.section_numbers);
        newFacts.set('applicable_act', rule.action.params.act_short);
        newFacts.set('action_retrieved_sections', true);
        break;

      case 'calculate_period':
        // This would be looked up from database in real scenario
        newFacts.set('calculated_limitation_period', rule.action.params.cause_of_action);
        newFacts.set('period_lookup_table', rule.action.params.lookup_table);
        newFacts.set('action_calculated_period', true);
        break;

      case 'find_court':
        newFacts.set('court_type', rule.action.params.court_type);
        newFacts.set('court_lookup_table', rule.action.params.lookup_table);
        newFacts.set('action_found_court', true);
        break;

      case 'suggest_procedure':
        newFacts.set('suggested_procedure', rule.action.params.procedure_name);
        newFacts.set('procedure_lookup_table', rule.action.params.lookup_table);
        newFacts.set('action_suggested_procedure', true);
        break;

      case 'cite_precedent':
        newFacts.set('precedent_lookup_table', rule.action.params.lookup_table);
        newFacts.set('precedent_filter', rule.action.params.filter);
        newFacts.set('action_cited_precedent', true);
        break;
    }

    return newFacts;
  }

  /**
   * Get derived facts in order (dependency chain)
   */
  getDerivedFacts(): DerivedFact[] {
    return Array.from(this.derivedFacts.values()).sort((a, b) => {
      return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    });
  }

  /**
   * Get applied rules in order
   */
  getAppliedRules(): string[] {
    return Array.from(this.appliedRules);
  }

  /**
   * Get inference statistics
   */
  getStatistics() {
    return {
      iterationsUsed: this.iterationCount,
      maxIterations: this.maxIterations,
      factsDerivED: this.derivedFacts.size,
      rulesApplied: this.appliedRules.size,
    };
  }

  /**
   * Reset the chainer state
   */
  reset() {
    this.derivedFacts.clear();
    this.appliedRules.clear();
    this.iterationCount = 0;
  }

  /**
   * Detect practice area from question (helper)
   */
  private detectPracticeArea(question: string): string | undefined {
    const lower = question.toLowerCase();

    const areas = {
      criminal: ['theft', 'crime', 'fir', 'arrest', 'bail', 'punishment', 'ipc', 'crpc'],
      civil: ['property', 'contract', 'compensation', 'suit', 'cpc', 'breach'],
      consumer: ['consumer', 'product', 'service', 'defective', 'warranty'],
      labour: ['labour', 'labor', 'employee', 'employer', 'wage', 'strike'],
      family: ['divorce', 'marriage', 'custody', 'alimony', 'succession'],
      constitutional: ['rights', 'article', 'constitution', 'fundamental'],
    };

    for (const [area, keywords] of Object.entries(areas)) {
      if (keywords.some((kw) => lower.includes(kw))) {
        return area;
      }
    }

    return undefined;
  }
}

export default ForwardChainer;
