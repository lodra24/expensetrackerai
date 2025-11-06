/**
 * Performance monitoring and profiling utilities for ExpenseTracker AI
 */

export interface PerformanceMetrics {
  operationName: string;
  startTime: number;
  endTime: number;
  duration: number;
  metadata?: Record<string, any>;
}

export class PerformanceMonitor {
  private static metrics: PerformanceMetrics[] = [];
  private static activeOperations = new Map<string, number>();

  /**
   * Start timing an operation
   */
  static startOperation(name: string): string {
    const operationId = `${name}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.activeOperations.set(operationId, performance.now());
    return operationId;
  }

  /**
   * End timing an operation and record metrics
   */
  static endOperation(operationId: string, metadata?: Record<string, any>): PerformanceMetrics | null {
    const startTime = this.activeOperations.get(operationId);
    if (!startTime) return null;

    const endTime = performance.now();
    const duration = endTime - startTime;

    const metric: PerformanceMetrics = {
      operationName: operationId.split('-')[0],
      startTime,
      endTime,
      duration,
      metadata,
    };

    this.metrics.push(metric);
    this.activeOperations.delete(operationId);

    // Log slow operations (> 1000ms)
    if (duration > 1000) {
      console.warn(`🐌 Slow operation detected: ${metric.operationName} took ${duration.toFixed(2)}ms`);
    }

    return metric;
  }

  /**
   * Get all recorded metrics
   */
  static getMetrics(): PerformanceMetrics[] {
    return [...this.metrics];
  }

  /**
   * Get metrics for a specific operation
   */
  static getMetricsForOperation(operationName: string): PerformanceMetrics[] {
    return this.metrics.filter(m => m.operationName === operationName);
  }

  /**
   * Clear all metrics
   */
  static clearMetrics(): void {
    this.metrics = [];
    this.activeOperations.clear();
  }

  /**
   * Get performance summary
   */
  static getSummary(): Record<string, { count: number; avgDuration: number; maxDuration: number; totalDuration: number }> {
    const summary: Record<string, { count: number; avgDuration: number; maxDuration: number; totalDuration: number }> = {};

    for (const metric of this.metrics) {
      if (!summary[metric.operationName]) {
        summary[metric.operationName] = {
          count: 0,
          avgDuration: 0,
          maxDuration: 0,
          totalDuration: 0,
        };
      }

      const stat = summary[metric.operationName];
      stat.count++;
      stat.totalDuration += metric.duration;
      stat.maxDuration = Math.max(stat.maxDuration, metric.duration);
      stat.avgDuration = stat.totalDuration / stat.count;
    }

    return summary;
  }
}

/**
 * Database query performance wrapper
 */
export function withDbPerformanceTracking<T>(
  operationName: string,
  queryFn: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  return new Promise(async (resolve, reject) => {
    const operationId = PerformanceMonitor.startOperation(`db-${operationName}`);
    
    try {
      const result = await queryFn();
      PerformanceMonitor.endOperation(operationId, metadata);
      resolve(result);
    } catch (error) {
      PerformanceMonitor.endOperation(operationId, { ...metadata, error: error.message });
      reject(error);
    }
  });
}

/**
 * AI API call performance wrapper
 */
export function withAIPerformanceTracking<T>(
  operationName: string,
  aiFn: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  return new Promise(async (resolve, reject) => {
    const operationId = PerformanceMonitor.startOperation(`ai-${operationName}`);
    
    try {
      const result = await aiFn();
      PerformanceMonitor.endOperation(operationId, metadata);
      resolve(result);
    } catch (error) {
      PerformanceMonitor.endOperation(operationId, { ...metadata, error: error.message });
      reject(error);
    }
  });
}

/**
 * Performance monitoring decorator for server actions
 */
export function trackPerformance(operationName: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const operationId = PerformanceMonitor.startOperation(operationName);
      
      try {
        const result = await originalMethod.apply(this, args);
        PerformanceMonitor.endOperation(operationId, { args: args.length });
        return result;
      } catch (error) {
        PerformanceMonitor.endOperation(operationId, { args: args.length, error: error.message });
        throw error;
      }
    };

    return descriptor;
  };
}