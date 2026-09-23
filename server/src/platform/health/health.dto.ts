import { ApiProperty } from '@nestjs/swagger';

export class HealthDto {
  @ApiProperty({ example: 'ok' })
  status: string;

  @ApiProperty({
    description: 'Seconds since the process started',
    example: 42,
  })
  uptimeSeconds: number;

  @ApiProperty({ example: '2026-09-21T10:00:00.000Z' })
  timestamp: string;
}
