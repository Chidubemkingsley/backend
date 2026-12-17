import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { PrismaModule } from '../prisma/prisma.module';
import { StellarModule } from '../stellar/stellar.module';
import { HeartbeatJob } from '../scheduler/heartbeat.job';

@Module({
  imports: [PrismaModule, StellarModule],
  controllers: [HealthController],
  providers: [HealthService, HeartbeatJob],
  exports: [HealthService, HeartbeatJob],
})
export class HealthModule {}
