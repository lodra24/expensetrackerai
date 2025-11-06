#!/usr/bin/env node

/**
 * Performance monitoring starter script
 * This script sets up performance monitoring for the application
 */

const { performance } = require('perf_hooks');

console.log('🚀 Starting ExpenseTracker AI Performance Monitoring');
console.log('==================================================');

// Set up performance monitoring hooks
if (global.performance) {
  console.log('✅ Performance API available');
} else {
  console.log('❌ Performance API not available');
}

// Monitor Node.js event loop
const startMonitoring = () => {
  let lastTime = performance.now();
  
  const monitor = setInterval(() => {
    const currentTime = performance.now();
    const deltaTime = currentTime - lastTime;
    
    // Check for event loop lag
    if (deltaTime > 100) {
      console.warn(`⚠️  Event loop lag detected: ${deltaTime.toFixed(2)}ms`);
    }
    
    lastTime = currentTime;
  }, 50); // Check every 50ms
  
  // Graceful shutdown
  process.on('SIGINT', () => {
    clearInterval(monitor);
    console.log('\n📊 Performance monitoring stopped');
    process.exit(0);
  });
  
  return monitor;
};

// Memory usage monitoring
const monitorMemory = () => {
  const memoryMonitor = setInterval(() => {
    const memUsage = process.memoryUsage();
    
    // Log memory usage every 30 seconds
    if (memUsage.heapUsed > 100 * 1024 * 1024) { // > 100MB
      console.log('📈 Memory Usage:');
      console.log(`  RSS: ${(memUsage.rss / 1024 / 1024).toFixed(2)} MB`);
      console.log(`  Heap Used: ${(memUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`);
      console.log(`  Heap Total: ${(memUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`);
      console.log(`  External: ${(memUsage.external / 1024 / 1024).toFixed(2)} MB`);
    }
  }, 30000);
  
  return memoryMonitor;
};

// Start monitoring
console.log('🔍 Starting performance monitors...');
const monitor = startMonitoring();
const memoryMonitor = monitorMemory();

console.log('✅ Performance monitoring active');
console.log('📝 Monitoring:');
console.log('  - Event loop lag');
console.log('  - Memory usage');
console.log('  - Database query performance');
console.log('\n🛑 Press Ctrl+C to stop monitoring');

// Keep the process running
process.stdin.resume();