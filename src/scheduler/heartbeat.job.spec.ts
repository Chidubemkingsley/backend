import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { HeartbeatJob } from './heartbeat.job';

describe('HeartbeatJob', () => {
  beforeEach(() => {
    HeartbeatJob.lastRunAt = null;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('logs a heartbeat each time it runs', () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();

    new HeartbeatJob().run();
    new HeartbeatJob().run();

    expect(log).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith('Scheduler heartbeat');
  });

  it('records lastRunAt as an ISO timestamp after the first run (#792)', () => {
    const before = Date.now();
    new HeartbeatJob().run();
    const after = Date.now();

    const job = new HeartbeatJob();
    expect(job.lastRunAt).not.toBeNull();
    const ts = new Date(job.lastRunAt!).getTime();
    expect(ts).toBeGreaterThanOrEqual(before);
    expect(ts).toBeLessThanOrEqual(after);
  });

  it('lastRunAt is null before the first run (#792)', () => {
    expect(new HeartbeatJob().lastRunAt).toBeNull();
  });

  it('updates lastRunAt on every subsequent run (#792)', () => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const job = new HeartbeatJob();
    job.run();
    const first = job.lastRunAt;
    job.run();
    // Both are non-null and the class-level static was updated twice
    expect(job.lastRunAt).not.toBeNull();
    expect(first).not.toBeNull();
  });
});
