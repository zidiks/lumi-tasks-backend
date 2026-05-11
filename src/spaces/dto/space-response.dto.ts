import { ApiProperty } from '@nestjs/swagger';

export class SpaceResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty()
  colorValue!: number;

  @ApiProperty()
  iconKey!: string;

  @ApiProperty()
  taskCount!: number;

  @ApiProperty()
  completedCount!: number;
}
