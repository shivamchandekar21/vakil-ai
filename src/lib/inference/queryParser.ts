// src/lib/inference/queryParser.ts
import { ParsedQuery, QueryIntent, EntityExtraction } from './types';

/**
 * Query Parser - Convert user input to structured query
 */
export class QueryParser {
  private readonly INTENT_KEYWORDS: Record<QueryIntent, string[]> = {
    retrieve_law: ['what', 'what is', 'define', 'explain', 'law', 'section', 'act'],
    calculate_limit: ['time limit', 'deadline', 'how long', 'when', 'expiry', 'period'],
    find_court: ['where', 'file', 'court', 'jurisdiction', 'which court'],
    suggest_procedure: ['how to', 'steps', 'procedure', 'process', 'file'],
    check_precedent: ['case', 'judgment', 'verdict', 'court decision', 'precedent'],
    check_validity: ['valid', 'valid?', 'enforceable', 'legal', 'allowed'],
  };

  private readonly STOPWORDS = new Set([
    'the', 'a', 'an', 'and', 'or', 'in', 'on', 'at', 'by', 'for', 'to', 'is',
    'under', 'as', 'of', 'with', 'be', 'am', 'are', 'been', 'being', 'have',
    'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could',
    'may', 'might', 'must', 'can', 'shall', 'i', 'you', 'he', 'she', 'it',
    'we', 'they', 'this', 'that', 'these', 'those', 'my', 'your', 'his', 'her',
  ]);

  parse(userQuestion: string): ParsedQuery {
    const lowerQuestion = userQuestion.toLowerCase();
    
    // Determine intent
    const intent = this.determineIntent(lowerQuestion);
    
    // Extract keywords
    const keywords = this.extractKeywords(userQuestion);
    
    // Extract entities
    const entities = this.extractEntities(userQuestion);
    
    // Calculate confidence
    const confidence = this.calculateConfidence(keywords, intent);

    return {
      original: userQuestion,
      keywords,
      intent,
      extractedEntities: entities,
      confidence,
    };
  }

  private determineIntent(lowerQuestion: string): QueryIntent {
    let bestMatch: QueryIntent = 'retrieve_law';
    let maxMatches = 0;

    for (const [intent, keywords] of Object.entries(this.INTENT_KEYWORDS)) {
      const matches = keywords.filter((kw) => lowerQuestion.includes(kw)).length;
      
      if (matches > maxMatches) {
        maxMatches = matches;
        bestMatch = intent as QueryIntent;
      }
    }

    return bestMatch;
  }

  private extractKeywords(question: string): string[] {
    return question
      .toLowerCase()
      .split(/[\s\-\.?,;:!'"()]+/)
      .filter(
        (word) =>
          word.length > 2 &&
          !this.STOPWORDS.has(word) &&
          !/^\d+$/.test(word)
      )
      .slice(0, 10);
  }

  private extractEntities(question: string): EntityExtraction {
    const entities: EntityExtraction = {
      entities: [],
    };

    // Extract action (what happened)
    const actionMatch = question.match(
      /(?:theft|steal|cheat|fraud|defame|assault|injury|damage|breach|breach|violate|infringe|criminal|civil|contract)/i
    );
    if (actionMatch) entities.action = actionMatch[0].toLowerCase();

    // Extract amount (money)
    const amountMatch = question.match(/(?:rs\.?|rupees?|₹)\s*(\d+(?:,\d+)*)/i);
    if (amountMatch) {
      entities.amount = parseInt(amountMatch[1].replace(/,/g, ''), 10);
    }

    // Extract location/state
    const stateMatch = question.match(
      /(?:delhi|mumbai|bangalore|pune|chennai|kolkata|tamil\s*nadu|karnataka|maharashtra|gujrat|up|uttar\s*pradesh|haryana|punjab|himachal)/i
    );
    if (stateMatch) entities.location = stateMatch[0].toLowerCase();

    // Extract timeframe
    const timeMatch = question.match(/(\d+)\s*(?:days?|months?|years?|weeks?)/i);
    if (timeMatch) entities.timeframe = timeMatch[0].toLowerCase();

    // General entities
    entities.entities = this.extractKeywords(question);

    return entities;
  }

  private calculateConfidence(keywords: string[], intent: QueryIntent): number {
    // More keywords = higher confidence
    const keywordScore = Math.min(keywords.length / 5, 1);
    
    // Some intents are easier to identify
    const intentConfidence: Record<QueryIntent, number> = {
      retrieve_law: 0.85,
      calculate_limit: 0.90,
      find_court: 0.85,
      suggest_procedure: 0.80,
      check_precedent: 0.75,
      check_validity: 0.80,
    };

    return (keywordScore + intentConfidence[intent]) / 2;
  }
}

export default QueryParser;
