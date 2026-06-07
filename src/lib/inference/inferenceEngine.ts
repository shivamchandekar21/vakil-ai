// src/lib/inference/inferenceEngine.ts
import { getSupabase } from '@/lib/supabase';
import { generateEmbeddings } from '@/lib/embeddings';
import QueryParser from './queryParser';
import PatternMatcher from './patternMatcher';
import ForwardChainer from './forwardChainer';
import {
  findMatchingRules,
  getRulesForAct,
  getRulesByType,
} from './ruleDefinitions';
import {
  InferenceResult,
  ParsedQuery,
  ReasoningStep,
  Citation,
  LegalSection,
  Judgement,
} from './types';

/**
 * Main Inference Engine
 * Orchestrates: Query Parsing → Forward Chaining → Rule Matching → Data Retrieval → Result Formatting
 */
export class InferenceEngine {
  private queryParser: QueryParser;
  private patternMatcher: PatternMatcher;
  private forwardChainer: ForwardChainer;
  private supabase = getSupabase();

  constructor() {
    this.queryParser = new QueryParser();
    this.patternMatcher = new PatternMatcher();
    this.forwardChainer = new ForwardChainer();
  }

  /**
   * Main entry point - Process user query through inference
   */
  async process(userQuestion: string): Promise<InferenceResult> {
    const startTime = Date.now();

    try {
      // Step 1: Parse query into structured format
      const parsedQuery = this.queryParser.parse(userQuestion);
      console.log('[Inference] Parsed query:', parsedQuery);

      // Step 2: Initialize working memory with query facts
      const initialFacts = this.initializeWorkingMemory(parsedQuery);

      // Step 3: Run forward chaining to derive facts
      console.log('[Inference] Starting forward chaining...');
      const derivedFacts = await this.forwardChainer.infer(initialFacts, parsedQuery);
      console.log(`[Inference] Forward chaining derived ${derivedFacts.length} facts`);

      // Step 4: Find matching rules (now informed by derived facts)
      const matchedRules = findMatchingRules(
        parsedQuery.keywords,
        this.detectPracticeArea(userQuestion)
      );
      console.log('[Inference] Matched rules:', matchedRules.length);

      // Step 5: Execute rule actions
      const sections = await this.retrieveSections(parsedQuery);
      const judgements = await this.retrieveJudgements(parsedQuery);
      const limitations = await this.retrieveLimitations(parsedQuery);
      const courts = await this.retrieveCourts(parsedQuery);
      const procedures = await this.retrieveProcedures(parsedQuery);

      // Step 6: Score and rank results
      const sectionScores = this.patternMatcher.matchSections(
        sections,
        parsedQuery.keywords,
        this.detectPracticeArea(userQuestion)
      );

      const judgementScores = this.patternMatcher.matchJudgements(
        judgements,
        parsedQuery.keywords,
        this.detectPracticeArea(userQuestion)
      );

      const limitScores = this.patternMatcher.matchLimitations(
        limitations,
        parsedQuery.keywords
      );

      const courtScores = this.patternMatcher.matchCourts(
        courts,
        parsedQuery.extractedEntities.amount,
        parsedQuery.keywords
      );

      const procScores = this.patternMatcher.matchProcedures(
        procedures,
        parsedQuery.keywords,
        this.detectPracticeArea(userQuestion)
      );

      // Step 7: Build reasoning chain (informed by forward chaining)
      const reasoningSteps = this.buildReasoningChain(
        parsedQuery,
        matchedRules,
        derivedFacts,
        {
          sectionScores,
          judgementScores,
          limitScores,
          courtScores,
          procScores,
        }
      );

      // Step 8: Extract citations
      const citations = this.extractCitations(sections, judgements);

      // Step 9: Compile result
      const result: InferenceResult = {
        query: userQuestion,
        intent: parsedQuery.intent,
        matchedRules,
        derivedFacts,
        applicableSections: sections.slice(0, 5),
        relevantJudgements: judgements.slice(0, 3),
        limitationPeriod: limitations[0],
        jurisdictionalCourt: courts[0],
        suggestedProcedure: procedures[0],
        reasoning: reasoningSteps,
        confidence: this.calculateConfidence(
          parsedQuery,
          sectionScores,
          matchedRules,
          derivedFacts
        ),
        citations,
        caveats: this.generateCaveats(parsedQuery, matchedRules),
      };

      console.log(
        `[Inference] Completed in ${Date.now() - startTime}ms, Confidence: ${result.confidence.toFixed(2)}`
      );
      return result;
    } catch (error) {
      console.error('[Inference] Error:', error);
      throw error;
    }
  }

  /**
   * Retrieve relevant sections using semantic search
   */
  private async retrieveSections(parsedQuery: ParsedQuery): Promise<LegalSection[]> {
    try {
      // Generate embedding for semantic search
      const embedding = await generateEmbeddings(parsedQuery.original);

      // Use Supabase RPC function for vector search
      const { data: sections, error } = await this.supabase.rpc(
        'search_sections',
        {
          query_embedding: embedding,
          filter_area: this.detectPracticeArea(parsedQuery.original) || null,
          match_count: 10,
        }
      );

      if (error) {
        console.error('Supabase section search error:', error);
        return [];
      }

      return (sections || []) as LegalSection[];
    } catch (error) {
      console.error('Section retrieval error:', error);
      return [];
    }
  }

  /**
   * Retrieve relevant judgements using semantic search
   */
  private async retrieveJudgements(
    parsedQuery: ParsedQuery
  ): Promise<Judgement[]> {
    try {
      const embedding = await generateEmbeddings(parsedQuery.original);

      const { data: judgements, error } = await this.supabase.rpc(
        'search_judgements',
        {
          query_embedding: embedding,
          filter_area: this.detectPracticeArea(parsedQuery.original) || null,
          match_count: 6,
        }
      );

      if (error) {
        console.error('Supabase judgement search error:', error);
        return [];
      }

      return (judgements || []) as Judgement[];
    } catch (error) {
      console.error('Judgement retrieval error:', error);
      return [];
    }
  }

  /**
   * Retrieve limitation periods
   */
  private async retrieveLimitations(parsedQuery: ParsedQuery) {
    try {
      const { data, error } = await this.supabase
        .from('limitation_periods')
        .select('*')
        .limit(5);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Limitation retrieval error:', error);
      return [];
    }
  }

  /**
   * Retrieve court jurisdictions
   */
  private async retrieveCourts(parsedQuery: ParsedQuery) {
    try {
      const { data, error } = await this.supabase
        .from('court_jurisdiction')
        .select('*')
        .limit(5);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Court retrieval error:', error);
      return [];
    }
  }

  /**
   * Retrieve legal procedures
   */
  private async retrieveProcedures(parsedQuery: ParsedQuery) {
    try {
      const { data, error } = await this.supabase
        .from('legal_procedures')
        .select('*')
        .limit(5);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Procedure retrieval error:', error);
      return [];
    }
  }

  /**
   * Build step-by-step reasoning explanation (with forward chaining steps)
   */
  private buildReasoningChain(
    parsedQuery: ParsedQuery,
    matchedRules: any[],
    derivedFacts: any[],
    scores: any
  ): ReasoningStep[] {
    const steps: ReasoningStep[] = [];

    steps.push({
      order: 1,
      step: `Parsed query intent as: ${parsedQuery.intent}`,
      basis: 'rule',
      sources: parsedQuery.keywords,
    });

    steps.push({
      order: 2,
      step: `Initialized working memory with ${Object.keys(parsedQuery.extractedEntities).length} extracted entities`,
      basis: 'rule',
      sources: ['Query parsing'],
    });

    // Forward chaining steps
    if (derivedFacts.length > 0) {
      steps.push({
        order: 3,
        step: `Forward chaining derived ${derivedFacts.length} new facts through rule inference`,
        basis: 'rule',
        sources: derivedFacts.map((f) => f.derivedFrom.ruleId),
      });

      // Show individual derived facts
      derivedFacts.slice(0, 3).forEach((fact, idx) => {
        steps.push({
          order: 3.1 + idx * 0.1,
          step: `Derived: "${fact.fact}" from rule ${fact.derivedFrom.ruleId}`,
          basis: 'rule',
          sources: [fact.derivedFrom.type],
        });
      });

      if (derivedFacts.length > 3) {
        steps.push({
          order: 3.4,
          step: `... and ${derivedFacts.length - 3} more derived facts`,
          basis: 'rule',
          sources: ['Forward chaining'],
        });
      }
    } else {
      steps.push({
        order: 3,
        step: 'No additional facts derived through forward chaining',
        basis: 'rule',
        sources: ['Base case'],
      });
    }

    steps.push({
      order: 4,
      step: `Matched ${matchedRules.length} applicable inference rules`,
      basis: 'rule',
      sources: matchedRules.map((r) => r.name),
    });

    if (scores.sectionScores.length > 0) {
      steps.push({
        order: 5,
        step: `Found ${scores.sectionScores.length} relevant sections (top match: ${scores.sectionScores[0].score.toFixed(2)})`,
        basis: 'rag',
        sources: [`Section match score: ${scores.sectionScores[0].score}`],
      });
    }

    if (scores.judgementScores.length > 0) {
      steps.push({
        order: 6,
        step: `Found ${scores.judgementScores.length} relevant judgements`,
        basis: 'rag',
        sources: [`Judgement match score: ${scores.judgementScores[0].score}`],
      });
    }

    if (scores.limitScores.length > 0) {
      steps.push({
        order: 7,
        step: 'Retrieved applicable limitation period',
        basis: 'database',
        sources: ['Limitation Act'],
      });
    }

    return steps;
  }

  /**
   * Extract citations from results
   */
  private extractCitations(
    sections: LegalSection[],
    judgements: Judgement[]
  ): Citation[] {
    const citations: Citation[] = [];

    sections.forEach((section, idx) => {
      citations.push({
        act_short: section.act_short,
        section_number: section.number,
        reference_type: idx === 0 ? 'principal' : 'supporting',
        excerpt: section.title,
      });
    });

    judgements.forEach((judgement) => {
      citations.push({
        act_short: 'Precedent',
        section_number: judgement.citation,
        reference_type: 'precedent',
        excerpt: judgement.holding,
      });
    });

    return citations;
  }

  /**
   * Calculate overall confidence (including forward chaining results)
   */
  private calculateConfidence(
    parsedQuery: ParsedQuery,
    sectionScores: any[],
    matchedRules: any[],
    derivedFacts: any[] = []
  ): number {
    let confidence = 0;

    // Query parsing confidence (30%)
    confidence += parsedQuery.confidence * 0.3;

    // Rule matching confidence (25%)
    const avgRuleConfidence =
      matchedRules.length > 0
        ? matchedRules.reduce((sum, r) => sum + r.confidence, 0) /
          matchedRules.length
        : 0;
    confidence += avgRuleConfidence * 0.25;

    // Forward chaining confidence (15%) - More derived facts = higher confidence in reasoning
    const derivedFactsConfidence =
      derivedFacts.length > 0
        ? Math.min((derivedFacts.length / 5) * 0.15, 0.15)
        : 0;
    confidence += derivedFactsConfidence;

    // Section matching confidence (30%)
    const avgSectionScore =
      sectionScores.length > 0
        ? sectionScores[0].score
        : 0;
    confidence += avgSectionScore * 0.3;

    return Math.min(confidence, 1.0);
  }

  /**
   * Initialize working memory with facts from parsed query
   */
  private initializeWorkingMemory(parsedQuery: ParsedQuery): Map<string, any> {
    const workingMemory = new Map<string, any>();

    // Add query facts
    workingMemory.set('query_intent', parsedQuery.intent);
    workingMemory.set('query_keywords', parsedQuery.keywords);
    workingMemory.set('query_confidence', parsedQuery.confidence);

    // Add extracted entities
    if (parsedQuery.extractedEntities.action) {
      workingMemory.set('action', parsedQuery.extractedEntities.action);
    }
    if (parsedQuery.extractedEntities.amount !== undefined) {
      workingMemory.set('amount', parsedQuery.extractedEntities.amount);
    }
    if (parsedQuery.extractedEntities.location) {
      workingMemory.set('location', parsedQuery.extractedEntities.location);
    }
    if (parsedQuery.extractedEntities.timeframe) {
      workingMemory.set('timeframe', parsedQuery.extractedEntities.timeframe);
    }

    // Add practice area
    const practiceArea = this.detectPracticeArea(parsedQuery.original);
    if (practiceArea) {
      workingMemory.set('practice_area', practiceArea);
    }

    console.log('[Inference] Initialized working memory with facts:', workingMemory.size);
    return workingMemory;
  }

  /**
   * Generate legal caveats
   */
  private generateCaveats(parsedQuery: ParsedQuery, matchedRules: any[]): string[] {
    const caveats: string[] = [
      'This is an AI-assisted analysis and not a substitute for professional legal advice.',
      'Always consult with a qualified lawyer for specific legal matters.',
    ];

    if (parsedQuery.confidence < 0.6) {
      caveats.push(
        'The query was ambiguous. Please clarify your question for more accurate results.'
      );
    }

    if (matchedRules.length === 0) {
      caveats.push(
        'No specific rules matched your query. Results based on semantic search only.'
      );
    }

    return caveats;
  }

  /**
   * Detect practice area from question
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

export default InferenceEngine;
