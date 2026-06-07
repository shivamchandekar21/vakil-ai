// src/lib/inference/ruleDefinitions.ts
import { InferenceRule } from './types';

/**
 * Inference Rules Database
 * These are deterministic, non-LLM rules that guide the inference engine
 * Aligned with Supabase schema
 */

export const INFERENCE_RULES: InferenceRule[] = [
  // ═══════════════════════════════════════════════════════════
  // SECTION MAPPING RULES — Query → Applicable Sections
  // ═══════════════════════════════════════════════════════════

  {
    id: 'rule_theft',
    name: 'Identify Theft-Related Sections',
    type: 'section_mapping',
    condition: {
      keywords: ['theft', 'stealing', 'stolen', 'larceny'],
      practice_area: 'criminal',
    },
    action: {
      type: 'retrieve_sections',
      params: {
        act_short: 'IPC',
        section_numbers: ['378', '379', '380', '381'],
      },
    },
    precedence: 95,
    confidence: 0.98,
    applicableActs: ['IPC'],
    relatedSections: ['378', '379', '380', '381', '411', '413'],
    examples: [
      'What is the law on theft?',
      'Punishment for stealing',
      'Sections related to theft',
    ],
  },

  {
    id: 'rule_cheating',
    name: 'Identify Cheating-Related Sections',
    type: 'section_mapping',
    condition: {
      keywords: ['cheat', 'cheating', 'fraud', 'deception', 'misrepresent'],
      practice_area: 'criminal',
    },
    action: {
      type: 'retrieve_sections',
      params: {
        act_short: 'IPC',
        section_numbers: ['415', '416', '417', '420'],
      },
    },
    precedence: 95,
    confidence: 0.97,
    applicableActs: ['IPC'],
    relatedSections: ['415', '416', '417', '420', '421', '422'],
    examples: [
      'What is cheating under IPC?',
      'Punishment for fraud',
      'Sections on misrepresentation',
    ],
  },

  {
    id: 'rule_defamation',
    name: 'Identify Defamation-Related Sections',
    type: 'section_mapping',
    condition: {
      keywords: ['defamation', 'slander', 'libel', 'character', 'reputation'],
      practice_area: 'criminal',
    },
    action: {
      type: 'retrieve_sections',
      params: {
        act_short: 'IPC',
        section_numbers: ['499', '500'],
      },
    },
    precedence: 92,
    confidence: 0.96,
    applicableActs: ['IPC'],
    relatedSections: ['499', '500', '501', '502', '503'],
    examples: [
      'What is defamation?',
      'Punishment for libel',
      'Character defamation law',
    ],
  },

  {
    id: 'rule_crpc_bail',
    name: 'Identify Bail-Related CrPC Sections',
    type: 'section_mapping',
    condition: {
      keywords: ['bail', 'release', 'bond', 'custody'],
      practice_area: 'criminal',
    },
    action: {
      type: 'retrieve_sections',
      params: {
        act_short: 'CrPC',
        section_numbers: ['436', '437', '438', '439'],
      },
    },
    precedence: 93,
    confidence: 0.96,
    applicableActs: ['CrPC'],
    relatedSections: ['436', '437', '438', '439', '440', '441'],
    examples: [
      'What is bail?',
      'How to get bail?',
      'Conditions of bail',
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // LIMITATION PERIOD RULES
  // ═══════════════════════════════════════════════════════════

  {
    id: 'rule_limit_criminal_prosecution',
    name: 'Criminal Prosecution Limitation',
    type: 'limitation_period',
    condition: {
      keywords: ['file', 'complain', 'fir', 'prosecution', 'case'],
      practice_area: 'criminal',
    },
    action: {
      type: 'calculate_period',
      params: {
        lookup_table: 'limitation_periods',
        cause_of_action: 'Criminal prosecution',
      },
    },
    precedence: 90,
    confidence: 0.95,
    applicableActs: ['Limitation Act'],
    relatedSections: ['3'],
    examples: [
      'Time limit to file FIR',
      'When does criminal case expire?',
    ],
  },

  {
    id: 'rule_limit_civil_suit',
    name: 'Civil Suit Limitation',
    type: 'limitation_period',
    condition: {
      keywords: ['sue', 'civil', 'compensation', 'damages'],
      practice_area: 'civil',
    },
    action: {
      type: 'calculate_period',
      params: {
        lookup_table: 'limitation_periods',
        cause_of_action: 'Civil suit',
      },
    },
    precedence: 90,
    confidence: 0.94,
    applicableActs: ['Limitation Act'],
    relatedSections: ['3'],
    examples: [
      'Time limit for civil case',
      'How long to sue someone?',
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // JURISDICTION RULES
  // ═══════════════════════════════════════════════════════════

  {
    id: 'rule_jurisdiction_consumer',
    name: 'Consumer Court Jurisdiction',
    type: 'jurisdiction',
    condition: {
      keywords: ['consumer', 'product', 'service', 'quality'],
      practice_area: 'consumer',
    },
    action: {
      type: 'find_court',
      params: {
        court_type: 'Consumer Commission',
        lookup_table: 'court_jurisdiction',
      },
    },
    precedence: 92,
    confidence: 0.95,
    applicableActs: ['Consumer Protection Act'],
    relatedSections: ['60', '61', '62'],
    examples: [
      'Where to file consumer complaint?',
      'Consumer forum jurisdiction',
    ],
  },

  {
    id: 'rule_jurisdiction_district_court',
    name: 'District Court Civil Jurisdiction',
    type: 'jurisdiction',
    condition: {
      keywords: ['property', 'money', 'civil', 'suit'],
      practice_area: 'civil',
      amount_range: [0, 1000000],
    },
    action: {
      type: 'find_court',
      params: {
        court_type: 'District Court',
        lookup_table: 'court_jurisdiction',
      },
    },
    precedence: 85,
    confidence: 0.92,
    applicableActs: ['CPC'],
    relatedSections: ['20', '21'],
    examples: [
      'Where to file property suit?',
      'Court for money recovery',
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // PROCEDURE RULES
  // ═══════════════════════════════════════════════════════════

  {
    id: 'rule_procedure_fir',
    name: 'File FIR Procedure',
    type: 'procedure',
    condition: {
      keywords: ['fir', 'file', 'police', 'crime', 'complaint'],
      practice_area: 'criminal',
    },
    action: {
      type: 'suggest_procedure',
      params: {
        procedure_name: 'File FIR',
        lookup_table: 'legal_procedures',
      },
    },
    precedence: 88,
    confidence: 0.96,
    applicableActs: ['CrPC'],
    relatedSections: ['154', '155', '156'],
    examples: [
      'How to file FIR?',
      'Steps to register criminal case',
    ],
  },

  {
    id: 'rule_procedure_legal_notice',
    name: 'Send Legal Notice Procedure',
    type: 'procedure',
    condition: {
      keywords: ['notice', 'send', 'demand', 'legal', 'warning'],
      practice_area: 'civil',
    },
    action: {
      type: 'suggest_procedure',
      params: {
        procedure_name: 'Send Legal Notice',
      },
    },
    precedence: 85,
    confidence: 0.93,
    applicableActs: ['CPC'],
    relatedSections: ['80'],
    examples: [
      'How to send legal notice?',
      'Legal notice procedure',
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // CROSS-REFERENCE RULES
  // ═══════════════════════════════════════════════════════════

  {
    id: 'rule_xref_ipc_crpc',
    name: 'IPC Section → CrPC Procedure',
    type: 'cross_reference',
    condition: {
      keywords: [],
      filters: { act_short: 'IPC' },
    },
    action: {
      type: 'retrieve_sections',
      params: {
        lookup_table: 'cross_refs',
        relationship: 'read_with',
      },
    },
    precedence: 80,
    confidence: 0.85,
    applicableActs: ['IPC', 'CrPC'],
    relatedSections: [],
    examples: [
      'Show relevant procedure sections',
      'Related CrPC sections',
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // CASE LAW RULES
  // ═══════════════════════════════════════════════════════════

  {
    id: 'rule_precedent_bail',
    name: 'Find Bail-Related Precedents',
    type: 'case_law',
    condition: {
      keywords: ['bail', 'precedent', 'supreme court', 'high court'],
      practice_area: 'criminal',
    },
    action: {
      type: 'cite_precedent',
      params: {
        lookup_table: 'judgements',
        filter: { keywords: ['bail', 'conditions'] },
      },
    },
    precedence: 82,
    confidence: 0.88,
    applicableActs: ['Constitution'],
    relatedSections: [],
    examples: [
      'Important bail judgments',
      'Court decisions on bail conditions',
    ],
  },

  {
    id: 'rule_precedent_fundamental_rights',
    name: 'Find Fundamental Rights Precedents',
    type: 'case_law',
    condition: {
      keywords: ['rights', 'constitution', 'article', 'freedom'],
      practice_area: 'constitutional',
    },
    action: {
      type: 'cite_precedent',
      params: {
        lookup_table: 'judgements',
        filter: { practice_area: 'constitutional' },
      },
    },
    precedence: 85,
    confidence: 0.90,
    applicableActs: ['Constitution of India'],
    relatedSections: ['12', '32', '226'],
    examples: [
      'Constitutional law precedents',
      'Landmark judgment on rights',
    ],
  },
];

// ═══════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════

/**
 * Find matching rules based on query keywords
 */
export function findMatchingRules(
  keywords: string[],
  practiceArea?: string
): InferenceRule[] {
  return INFERENCE_RULES.filter((rule) => {
    // Check keyword match
    const hasKeywordMatch = keywords.some((kw) =>
      rule.condition.keywords.some((ruleKw) =>
        ruleKw.toLowerCase().includes(kw.toLowerCase()) ||
        kw.toLowerCase().includes(ruleKw.toLowerCase())
      )
    );

    // Check practice area match
    const hasPracticeAreaMatch =
      !rule.condition.practice_area ||
      rule.condition.practice_area === practiceArea;

    return hasKeywordMatch && hasPracticeAreaMatch;
  }).sort((a, b) => b.precedence - a.precedence);
}

/**
 * Get rules by type
 */
export function getRulesByType(type: InferenceRule['type']): InferenceRule[] {
  return INFERENCE_RULES.filter((rule) => rule.type === type).sort(
    (a, b) => b.precedence - a.precedence
  );
}

/**
 * Get rules for specific act
 */
export function getRulesForAct(actShort: string): InferenceRule[] {
  return INFERENCE_RULES.filter((rule) =>
    rule.applicableActs.includes(actShort)
  ).sort((a, b) => b.precedence - a.precedence);
}

export default INFERENCE_RULES;
