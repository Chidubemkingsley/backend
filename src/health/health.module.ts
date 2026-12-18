import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';
import { PrismaModule } from '../prisma/prisma.module';
import { StellarModule } from '../stellar/stellar.module';
import { HeartbeatJob } from '../scheduler/heartbeat.job';
import { PendingTxModule } from '../pending-tx/pending-tx.module';

@Module({
  imports: [PrismaModule, StellarModule, PendingTxModule],
  controllers: [HealthController],
  providers: [HealthService, HeartbeatJob],
  exports: [HealthService, HeartbeatJob],
})
export class HealthModule {}
