#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 ExpenseTracker AI Performance Audit');
console.log('=====================================');

// 1. Dependency Analysis
console.log('\n📦 DEPENDENCY ANALYSIS');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const deps = packageJson.dependencies || {};
  const devDeps = packageJson.devDependencies || {};
  
  console.log(`Total dependencies: ${Object.keys(deps).length}`);
  console.log(`Total dev dependencies: ${Object.keys(devDeps).length}`);
  
  // Large dependencies
  const largeDeps = ['@clerk/nextjs', 'chart.js', 'react-chartjs-2', 'openai'];
  console.log('\nPotentially heavy dependencies:');
  largeDeps.forEach(dep => {
    if (deps[dep]) {
      console.log(`  - ${dep}: ${deps[dep].version}`);
    }
  });
  
  // Check for extraneous dependencies
  try {
    const npmLsOutput = fs.readFileSync('dependency-analysis.json', 'utf8');
    const analysis = JSON.parse(npmLsOutput);
    if (analysis.problems && analysis.problems.length > 0) {
      console.log('\n⚠️  Dependency issues found:');
      analysis.problems.forEach(problem => {
        console.log(`  - ${problem}`);
      });
    }
  } catch (e) {
    console.log('Could not analyze dependency issues');
  }
} catch (e) {
  console.log('Error analyzing dependencies:', e.message);
}

// 2. Code Analysis
console.log('\n📄 CODE ANALYSIS');

// Check for potential N+1 queries
const actionFiles = [
  'app/actions/getRecords.ts',
  'app/actions/getAIInsights.ts',
  'app/actions/addExpenseRecord.ts'
];

actionFiles.forEach(file => {
  try {
    const content = fs.readFileSync(file, 'utf8');
    console.log(`\n🔍 Analyzing ${file}:`);
    
    // Check for findMany without proper limits
    if (content.includes('findMany') && !content.includes('take:')) {
      console.log('  ⚠️  Potential unbounded query (missing take limit)');
    }
    
    // Check for missing indexes hints
    if (content.includes('where: {') && !content.includes('@@index')) {
      console.log('  ⚠️  Query without indexed field (check schema)');
    }
    
    // Check for sequential database calls
    const findManyCount = (content.match(/findMany/g) || []).length;
    if (findManyCount > 1) {
      console.log(`  ⚠️  Multiple findMany calls (${findManyCount}) - potential N+1`);
    }
    
  } catch (e) {
    console.log(`Could not analyze ${file}`);
  }
});

// 3. Bundle Size Estimation
console.log('\n📊 BUNDLE SIZE ESTIMATION');
try {
  const nextConfig = fs.readFileSync('next.config.ts', 'utf8');
  console.log('Next.js optimizations found:');
  
  if (nextConfig.includes('swcMinify:')) console.log('  ✓ SWC minification');
  if (nextConfig.includes('experimental:')) console.log('  ✓ Experimental features');
  if (nextConfig.includes('images:')) console.log('  ✓ Image optimization');
  
  // Check if static optimization is possible
  const appDir = fs.readdirSync('app', { withFileTypes: true });
  const pageFiles = appDir.filter(dirent => dirent.isFile() && dirent.name === 'page.tsx');
  console.log(`  Pages found: ${pageFiles.length}`);
  
} catch (e) {
  console.log('Error analyzing bundle configuration');
}

// 4. Database Schema Analysis
console.log('\n🗄️  DATABASE SCHEMA ANALYSIS');
try {
  const schema = fs.readFileSync('prisma/schema.prisma', 'utf8');
  
  console.log('Database configuration:');
  if (schema.includes('provider = "postgresql"')) console.log('  ✓ PostgreSQL');
  if (schema.includes('previewFeatures = ["nativeDistinct"]')) console.log('  ✓ Native distinct optimization');
  
  // Check indexes
  const indexes = schema.match(/@@index\(\[([^\]]+)\]\)/g) || [];
  console.log(`  Indexes found: ${indexes.length}`);
  indexes.forEach(index => console.log(`    ${index}`));
  
  // Check relations
  const relations = schema.match(/@relation/g) || [];
  console.log(`  Relations found: ${relations.length}`);
  
} catch (e) {
  console.log('Error analyzing database schema');
}

// 5. AI/External Service Analysis
console.log('\n🤖 AI/EXTERNAL SERVICE ANALYSIS');
try {
  const aiFile = fs.readFileSync('lib/ai.ts', 'utf8');
  
  console.log('AI integration analysis:');
  if (aiFile.includes('openai')) console.log('  ✓ OpenAI integration');
  if (aiFile.includes('openrouter.ai')) console.log('  ✓ OpenRouter integration');
  
  // Check for caching
  if (aiFile.includes('cache') || aiFile.includes('Cache')) {
    console.log('  ✓ Caching detected');
  } else {
    console.log('  ⚠️  No caching for AI responses');
  }
  
  // Check for timeouts
  if (aiFile.includes('timeout') || aiFile.includes('max_tokens')) {
    console.log('  ✓ Timeouts/limits configured');
  } else {
    console.log('  ⚠️  No explicit timeouts for AI calls');
  }
  
} catch (e) {
  console.log('Error analyzing AI integration');
}

console.log('\n✅ Performance audit completed!');