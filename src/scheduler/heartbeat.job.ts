import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

export const HEARTBEAT_JOB_NAME = 'scheduler-heartbeat';
export const HEARTBEAT_INTERVAL_SECONDS = 3600;

/**
 * Sample cron job, and a liveness signal for the scheduler itself: if this line
 * stops appearing hourly, no cron job is running. Copy it as the template for
 * real jobs and register them in `SchedulerModule`.
 *
 * #792 — lastRunAt is static so the HealthModule's injected instance reflects
 * the timestamp set by the SchedulerModule's cron instance.
 */
@Injectable()
export class HeartbeatJob {
  private readonly logger = new Logger(HeartbeatJob.name);

  /** ISO timestamp of the last successful heartbeat tick, or null before the first run. */
  static lastRunAt: string | null = null;

  get lastRunAt(): string | null {
    return HeartbeatJob.lastRunAt;
  }

  @Cron(CronExpression.EVERY_HOUR, { name: HEARTBEAT_JOB_NAME })
  run(): void {
    HeartbeatJob.lastRunAt = new Date().toISOString();
    this.logger.log('Scheduler heartbeat');
  }
}
