import { getDatabaseStatus } from '../config/db.js';

export function getHealth(req, res) {
  const databaseStatus = getDatabaseStatus();
  const isHealthy = databaseStatus === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    data: {
      status: isHealthy ? 'ok' : 'degraded',
      database: databaseStatus,
      timestamp: new Date().toISOString(),
    },
  });
}
