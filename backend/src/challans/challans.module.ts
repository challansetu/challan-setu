import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ChallansService } from './challans.service';
import { ChallansController } from './challans.controller';
import { ChallanProviderService } from './provider/challan-provider.service';
import { ChallanNormalizer } from './provider/challan-normalizer';
import { VehiclesModule } from '../vehicles/vehicles.module';

@Module({
  // JwtModule lets the public search endpoint OPTIONALLY decode a bearer token
  // (when present) so the per-account search quota can be applied even on the
  // unauthenticated /challans/public route.
  imports: [VehiclesModule, JwtModule.register({ secret: process.env.JWT_SECRET })],
  controllers: [ChallansController],
  providers: [ChallansService, ChallanProviderService, ChallanNormalizer],
  exports: [ChallansService],
})
export class ChallansModule {}
