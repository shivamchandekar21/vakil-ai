// src/lib/inference/__examples__/forwardChainingExample.ts
/**
 * Forward Chaining Example
 * Shows how the forward chaining engine works with a simple legal query
 * 
 * This is NOT part of the production code - it's for learning/testing
 */

import { ForwardChainer } from '../forwardChainer';
import { QueryParser } from '../queryParser';
import { DerivedFact } from '../types';

/**
 * Example 1: Basic Forward Chaining
 * Query: "What is punishment for cheating under IPC?"
 */
async function example1_BasicForwardChaining() {
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 1: Basic Forward Chaining');
  console.log('Query: "What is punishment for cheating under IPC?"');
  console.log('═══════════════════════════════════════════════════════════\n');

  // Step 1: Parse query
  const queryParser = new QueryParser();
  const query = queryParser.parse('What is punishment for cheating under IPC?');

  console.log('📝 Parsed Query:');
  console.log(`   Intent: ${query.intent}`);
  console.log(`   Keywords: ${query.keywords.join(', ')}`);
  console.log(`   Confidence: ${query.confidence.toFixed(2)}`);
  console.log(`   Entities: ${JSON.stringify(query.extractedEntities.entities)}\n`);

  // Step 2: Create initial facts
  const initialFacts = new Map<string, any>();
  initialFacts.set('query_intent', query.intent);
  initialFacts.set('query_keywords', query.keywords);
  initialFacts.set('practice_area', 'criminal');

  console.log('📚 Initial Working Memory:');
  for (const [key, value] of initialFacts.entries()) {
    console.log(`   ${key}: ${JSON.stringify(value)}`);
  }
  console.log();

  // Step 3: Run forward chaining
  const chainer = new ForwardChainer();
  const derivedFacts = await chainer.infer(initialFacts, query);

  console.log(`🔄 Forward Chaining Results:`);
  console.log(`   Facts Derived: ${derivedFacts.length}`);

  derivedFacts.forEach((fact, idx) => {
    console.log(`\n   [${idx + 1}] ${fact.fact}`);
    console.log(`       From Rule: ${fact.derivedFrom.ruleId}`);
    console.log(`       Type: ${fact.derivedFrom.type}`);
    console.log(`       Confidence: ${fact.confidence.toFixed(2)}`);
  });

  const stats = chainer.getStatistics();
  console.log(`\n📊 Statistics:`);
  console.log(`   Iterations Used: ${stats.iterationsUsed}/${stats.maxIterations}`);
  console.log(`   Rules Applied: ${stats.rulesApplied}`);
  console.log(`   Facts Derived: ${stats.factsDerivED}\n`);
}

/**
 * Example 2: Multi-step Forward Chaining
 * Query: "Where to file suit for ₹10 lakhs for property dispute?"
 */
async function example2_MultiStepChaining() {
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 2: Multi-step Forward Chaining');
  console.log('Query: "Where to file suit for ₹10 lakhs for property dispute?"');
  console.log('═══════════════════════════════════════════════════════════\n');

  // Parse query
  const queryParser = new QueryParser();
  const query = queryParser.parse('Where to file suit for ₹10 lakhs for property dispute?');

  console.log('📝 Parsed Query:');
  console.log(`   Intent: ${query.intent}`);
  console.log(`   Keywords: ${query.keywords.join(', ')}`);
  console.log(`   Amount: ₹${query.extractedEntities.amount || 'N/A'}`);
  console.log();

  // Create initial facts
  const initialFacts = new Map<string, any>();
  initialFacts.set('query_intent', query.intent);
  initialFacts.set('practice_area', 'civil');
  initialFacts.set('amount', 1000000); // ₹10 lakhs

  console.log('📚 Initial Working Memory:');
  for (const [key, value] of initialFacts.entries()) {
    console.log(`   ${key}: ${JSON.stringify(value)}`);
  }
  console.log();

  // Run forward chaining
  const chainer = new ForwardChainer();
  const derivedFacts = await chainer.infer(initialFacts, query);

  console.log(`🔄 Forward Chaining Results:`);
  derivedFacts.forEach((fact) => {
    console.log(`   ✓ Derived: ${fact.fact} (confidence: ${fact.confidence.toFixed(2)})`);
  });

  const stats = chainer.getStatistics();
  console.log(`\n📊 Took ${stats.iterationsUsed} iteration(s) to reach fixed point`);
  console.log(`   → ${stats.factsDerivED} facts derived\n`);
}

/**
 * Example 3: No Derivation Case
 * Query: "Tell me about Indian law"
 */
async function example3_NoDerivation() {
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 3: No Derivation (Fallback to RAG)');
  console.log('Query: "Tell me about Indian law"');
  console.log('═══════════════════════════════════════════════════════════\n');

  // Parse query
  const queryParser = new QueryParser();
  const query = queryParser.parse('Tell me about Indian law');

  console.log('📝 Parsed Query:');
  console.log(`   Intent: ${query.intent}`);
  console.log(`   Keywords: ${query.keywords.join(', ')}`);
  console.log(`   Note: Very broad query, no specific rule matches\n`);

  // Create initial facts
  const initialFacts = new Map<string, any>();
  initialFacts.set('query_intent', query.intent);

  // Run forward chaining
  const chainer = new ForwardChainer();
  const derivedFacts = await chainer.infer(initialFacts, query);

  console.log(`🔄 Forward Chaining Results:`);
  if (derivedFacts.length === 0) {
    console.log('   → No facts derived (no matching rules)');
    console.log('   → System will fall back to pure RAG search\n');
  } else {
    derivedFacts.forEach((fact) => {
      console.log(`   ✓ ${fact.fact}`);
    });
  }
}

/**
 * Example 4: Viewing Derivation Chain
 * Show how facts are derived in sequence
 */
async function example4_DerivationChain() {
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('EXAMPLE 4: Derivation Chain Visualization');
  console.log('Query: "Punishment for cheating?"');
  console.log('═══════════════════════════════════════════════════════════\n');

  const queryParser = new QueryParser();
  const query = queryParser.parse('Punishment for cheating?');

  const initialFacts = new Map<string, any>();
  initialFacts.set('action', 'cheating');
  initialFacts.set('practice_area', 'criminal');

  const chainer = new ForwardChainer();
  const derivedFacts = await chainer.infer(initialFacts, query);

  console.log('📊 Derivation Chain:');
  console.log(`Initial Facts (${initialFacts.size}):`);
  for (const [key] of initialFacts.entries()) {
    console.log(`  └─ ${key}`);
  }

  console.log(`\nDerived Facts (${derivedFacts.length}):`);
  derivedFacts.forEach((fact, idx) => {
    const arrow = idx === derivedFacts.length - 1 ? '└─' : '├─';
    console.log(`  ${arrow} ${fact.fact}`);
    console.log(`     └─ via ${fact.derivedFrom.ruleId} (${fact.confidence.toFixed(2)})`);
  });

  console.log('\n⚡ Fixed Point Reached');
  console.log(`   → No new rules can be applied`);
  console.log(`   → Inference complete\n`);
}

/**
 * Run all examples
 */
async function runAllExamples() {
  console.log('\n\n╔═══════════════════════════════════════════════════════════╗');
  console.log('║        FORWARD CHAINING ENGINE - EXAMPLES                 ║');
  console.log('╚═══════════════════════════════════════════════════════════╝');

  try {
    await example1_BasicForwardChaining();
    await example2_MultiStepChaining();
    await example3_NoDerivation();
    await example4_DerivationChain();

    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║              ALL EXAMPLES COMPLETED SUCCESSFULLY           ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');
  } catch (error) {
    console.error('Error running examples:', error);
  }
}

// Export for use in tests or debugging
export {
  example1_BasicForwardChaining,
  example2_MultiStepChaining,
  example3_NoDerivation,
  example4_DerivationChain,
  runAllExamples,
};

// Run if this file is executed directly
if (require.main === module) {
  runAllExamples().catch(console.error);
}
