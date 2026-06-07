// src/lib/inference/patternMatcher.ts
import {
  LegalSection,
  Judgement,
  LimitationPeriod,
  CourtJurisdiction,
  LegalProcedure,
  MatchScore,
} from './types';

/**
 * Pattern Matcher - Find relevant legal documents
 * Works with Supabase search functions
 */
export class PatternMatcher {
  /**
   * Match keywords against sections
   * Uses simple keyword matching to supplement semantic search
   */
  matchSections(
    sections: LegalSection[],
    keywords: string[],
    practiceArea?: string
  ): MatchScore[] {
    const scores = sections.map((section) => {
      const score = this.scoreSection(section, keywords, practiceArea);
      return score;
    });

    return scores.sort((a, b) => b.score - a.score);
  }

  /**
   * Match limitations based on action/cause
   */
  matchLimitations(
    limitations: LimitationPeriod[],
    keywords: string[]
  ): MatchScore[] {
    const scores = limitations.map((limit) => {
      let score = 0;
      const matches = [];

      // Keyword match
      const keywordMatches = keywords.filter((kw) =>
        limit.keywords.some((lkw) =>
          lkw.toLowerCase().includes(kw.toLowerCase()) ||
          kw.toLowerCase().includes(lkw.toLowerCase())
        )
      );

      if (keywordMatches.length > 0) {
        score += 0.7;
        matches.push({
          type: 'keyword' as const,
          confidence: 0.7,
          details: `Matched keywords: ${keywordMatches.join(', ')}`,
        });
      }

      // Cause of action match
      const causeLower = limit.cause_of_action.toLowerCase();
      const causeMatches = keywords.filter((kw) =>
        causeLower.includes(kw.toLowerCase())
      );

      if (causeMatches.length > 0) {
        score += 0.3;
        matches.push({
          type: 'keyword' as const,
          confidence: 0.3,
          details: 'Matched cause of action',
        });
      }

      return {
        itemId: limit.id,
        itemType: 'period' as const,
        score,
        matches,
      };
    });

    return scores.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  }

  /**
   * Match courts based on dispute type and amount
   */
  matchCourts(
    courts: CourtJurisdiction[],
    amount?: number,
    keywords?: string[]
  ): MatchScore[] {
    const scores = courts.map((court) => {
      let score = 0;
      const matches = [];

      // Amount range match
      if (amount !== undefined) {
        if (
          amount >= court.amount_min &&
          (court.amount_max === null || amount <= court.amount_max)
        ) {
          score += 0.8;
          matches.push({
            type: 'rule' as const,
            confidence: 0.8,
            details: `Amount ${amount} falls within jurisdiction`,
          });
        }
      }

      // Dispute type keyword match
      if (keywords) {
        const disputeLower = court.dispute_type.toLowerCase();
        const typeMatches = keywords.filter((kw) =>
          disputeLower.includes(kw.toLowerCase())
        );

        if (typeMatches.length > 0) {
          score += 0.6;
          matches.push({
            type: 'keyword' as const,
            confidence: 0.6,
            details: `Matched dispute type: ${typeMatches.join(', ')}`,
          });
        }
      }

      return {
        itemId: court.id,
        itemType: 'procedure' as const,
        score,
        matches,
      };
    });

    return scores.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  }

  /**
   * Match procedures based on goal/action
   */
  matchProcedures(
    procedures: LegalProcedure[],
    keywords: string[],
    practiceArea?: string
  ): MatchScore[] {
    const scores = procedures.map((proc) => {
      let score = 0;
      const matches = [];

      // Name match
      const nameLower = proc.name.toLowerCase();
      const nameMatches = keywords.filter((kw) =>
        nameLower.includes(kw.toLowerCase())
      );

      if (nameMatches.length > 0) {
        score += 0.9;
        matches.push({
          type: 'keyword' as const,
          confidence: 0.9,
          details: `Procedure name matches: ${nameMatches.join(', ')}`,
        });
      }

      // Practice area match
      if (practiceArea && proc.practice_area === practiceArea) {
        score += 0.4;
        matches.push({
          type: 'rule' as const,
          confidence: 0.4,
          details: 'Practice area matches',
        });
      }

      // Step keywords match
      const stepKeywords = proc.steps
        .map((s) => s.action.toLowerCase().split(/\s+/))
        .flat();

      const stepMatches = keywords.filter((kw) =>
        stepKeywords.some((sk) => sk.includes(kw.toLowerCase()))
      );

      if (stepMatches.length > 0) {
        score += 0.5;
        matches.push({
          type: 'keyword' as const,
          confidence: 0.5,
          details: `Procedure steps match keywords: ${stepMatches.join(', ')}`,
        });
      }

      return {
        itemId: proc.id,
        itemType: 'procedure' as const,
        score,
        matches,
      };
    });

    return scores.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  }

  /**
   * Match judgements based on relevance
   */
  matchJudgements(
    judgements: Judgement[],
    keywords: string[],
    practiceArea?: string
  ): MatchScore[] {
    const scores = judgements.map((judgment) => {
      let score = 0;
      const matches = [];

      // Keyword match in holdings
      const holdingLower = judgment.holding.toLowerCase();
      const keywordMatches = keywords.filter((kw) =>
        holdingLower.includes(kw.toLowerCase())
      );

      if (keywordMatches.length > 0) {
        score += 0.7;
        matches.push({
          type: 'keyword' as const,
          confidence: 0.7,
          details: `Judgment holding matches: ${keywordMatches.join(', ')}`,
        });
      }

      // Judgment keywords match
      const jKeywordMatches = keywords.filter((kw) =>
        judgment.keywords.some((jkw) =>
          jkw.toLowerCase().includes(kw.toLowerCase())
        )
      );

      if (jKeywordMatches.length > 0) {
        score += 0.5;
        matches.push({
          type: 'keyword' as const,
          confidence: 0.5,
          details: `Judgment keywords match: ${jKeywordMatches.join(', ')}`,
        });
      }

      // Practice area match
      if (practiceArea && judgment.practice_area === practiceArea) {
        score += 0.4;
        matches.push({
          type: 'rule' as const,
          confidence: 0.4,
          details: 'Practice area matches',
        });
      }

      // Court prestige (SC > HC > Lower)
      const courtScore = {
        'Supreme Court': 0.3,
        'Supreme Court of India': 0.3,
        HC: 0.2,
        'High Court': 0.2,
      } as Record<string, number>;

      score += courtScore[judgment.court] || 0.1;
      matches.push({
        type: 'rule' as const,
        confidence: 0.1,
        details: `Court: ${judgment.court}`,
      });

      return {
        itemId: judgment.id,
        itemType: 'section' as const, // Reuse section type for now
        score,
        matches,
      };
    });

    return scores.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  }

  private scoreSection(
    section: LegalSection,
    keywords: string[],
    practiceArea?: string
  ): MatchScore {
    let score = 0;
    const matches = [];

    // Keyword match in section keywords
    const sectionKeywordMatches = keywords.filter((kw) =>
      section.keywords.some((sk) =>
        sk.toLowerCase().includes(kw.toLowerCase())
      )
    );

    if (sectionKeywordMatches.length > 0) {
      score += 0.6;
      matches.push({
        type: 'keyword' as const,
        confidence: 0.6,
        details: `Keywords: ${sectionKeywordMatches.join(', ')}`,
      });
    }

    // Title match
    const titleLower = section.title.toLowerCase();
    const titleMatches = keywords.filter((kw) => titleLower.includes(kw));

    if (titleMatches.length > 0) {
      score += 0.4;
      matches.push({
        type: 'keyword' as const,
        confidence: 0.4,
        details: `Title matches: ${titleMatches.join(', ')}`,
      });
    }

    // Practice area match
    if (practiceArea && section.practice_area === practiceArea) {
      score += 0.3;
      matches.push({
        type: 'rule' as const,
        confidence: 0.3,
        details: 'Practice area matches',
      });
    }

    // Semantic similarity if available
    if (section.similarity !== undefined && section.similarity > 0) {
      score += section.similarity * 0.5;
      matches.push({
        type: 'semantic' as const,
        confidence: section.similarity,
        details: `Semantic similarity: ${(section.similarity * 100).toFixed(1)}%`,
      });
    }

    return {
      itemId: section.id,
      itemType: 'section' as const,
      score: Math.min(score, 1.0),
      matches,
    };
  }
}

export default PatternMatcher;
