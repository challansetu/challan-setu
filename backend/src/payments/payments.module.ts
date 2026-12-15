import { Module } from '@nestjs/common';
import { PrismaModule } from '../config/prisma.module';
import { ChallansModule } from '../challans/challans.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [PrismaModule, ChallansModule],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
