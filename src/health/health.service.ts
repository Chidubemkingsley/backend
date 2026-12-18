import { Injectable, Optional, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StellarService } from '../stellar/stellar.service';
import {
  HeartbeatJob,
  HEARTBEAT_INTERVAL_SECONDS,
} from '../scheduler/heartbeat.job';
import {
  PendingTxCleanupService,
  CLEANUP_FAILURE_THRESHOLD,
} from '../pending-tx/pending-tx-cleanup.service';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
    @Optional() private readonly heartbeatJob: HeartbeatJob | null = null,
    @Optional() private readonly cleanupService: PendingTxCleanupService | null = null,
  ) {}

  /** Terminus-style RPC health indicator (#147): up/down plus latency. */
  async getRpc() {
    const { up, latencyMs } = await this.stellar.pingRpc();
    if (!up) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        status: 'down',
        latencyMs,
        message: 'Soroban RPC unreachable',
      });
    }
    return { status: 'up', latencyMs };
  }

  getHealth() {
    return { status: 'ok', service: 'stellar-tickets-backend' };
  }

  getLive() {
    return { status: 'ok' };
  }

  async getReady() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'connected' };
    } catch {
      throw new ServiceUnavailableException({
        statusCode: 503,
        status: 'error',
        database: 'disconnected',
        message: 'Database connection failed',
      });
    }
  }

  /** #792 — reports whether the scheduler heartbeat is running and when it last fired. */
  getScheduler() {
    return {
      intervalSeconds: HEARTBEAT_INTERVAL_SECONDS,
      lastRunAt: this.heartbeatJob?.lastRunAt ?? null,
    };
  }

  /** #744 — reports consecutive cleanup failures; status is 'degraded' once threshold is reached. */
  getCleanup() {
    const consecutiveFailures = this.cleanupService?.consecutiveFailures ?? 0;
    const lastFailureAt = this.cleanupService?.lastFailureAt ?? null;
    const degraded = consecutiveFailures >= CLEANUP_FAILURE_THRESHOLD;
    return {
      status: degraded ? 'degraded' : 'ok',
      consecutiveFailures,
      failureThreshold: CLEANUP_FAILURE_THRESHOLD,
      lastFailureAt,
    };
  }
}
