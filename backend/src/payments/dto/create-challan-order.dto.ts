import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class SelectedChallanDto {
  @ApiProperty({ example: 1000, description: 'Challan (fine) amount in INR' })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(500000)
  amount: number;

  @ApiProperty({ example: 'DL123456789', required: false, description: 'Govt challan number — used to mark it paid-via-Challan-Setu so it is not offered again' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  challanNo?: string;

  @ApiProperty({ example: 'Online', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  challanType?: string;

  @ApiProperty({ example: '2024-02-26', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  dateChallan?: string;

  @ApiProperty({ example: 'Without Helmet', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  offence?: string;
}

export class CreateChallanOrderDto {
  @ApiProperty({ example: 'DL7SBY5194' })
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.toUpperCase().replace(/[\s-]/g, '') : value))
  @Matches(/^[A-Z]{2}[0-9A-Z]{1,12}$/, { message: 'Invalid vehicle number' })
  vehicleNumber: string;

  @ApiProperty({ type: [SelectedChallanDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Select at least one challan' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SelectedChallanDto)
  challans: SelectedChallanDto[];

  @ApiProperty({ example: 'Aman Gupta' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value))
  name: string;

  @ApiProperty({ example: '9876543210' })
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Invalid Indian mobile number' })
  phone: string;

  @ApiProperty({ example: 'aman@example.com', required: false })
  @IsOptional()
  @IsEmail({}, { message: 'Invalid email address' })
  @MaxLength(150)
  email?: string;
}
