import mongoose from 'mongoose';

/**
 * Health check controller.
 * Returns system health including DB connection status and uptime.
 */
const healthController = {
  /**
   * GET /api/v1/health
   * Lightweight health probe for load balancers and monitoring.
   */
  getHealth: (req, res) => {
    const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbState = mongoose.connection.readyState;

    res.status(200).json({
      success: true,
      data: {
        service: 'quantlens-api',
        status: dbState === 1 ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        uptime: `${Math.floor(process.uptime())}s`,
        environment: process.env.NODE_ENV || 'development',
        database: {
          status: dbStates[dbState] || 'unknown',
          host: mongoose.connection.host || 'N/A',
          name: mongoose.connection.name || 'N/A',
        },
        memory: {
          rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`,
          heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
        },
      },
    });
  },

  /**
   * GET /api/v1/health/ready
   * Readiness probe — returns 200 only when DB is fully connected.
   * K8s / Docker health checks can use this to determine traffic routing.
   */
  getReadiness: (req, res) => {
    const isReady = mongoose.connection.readyState === 1;

    res.status(isReady ? 200 : 503).json({
      success: isReady,
      data: {
        ready: isReady,
        database: isReady ? 'connected' : 'not connected',
      },
    });
  },
};

export default healthController;
