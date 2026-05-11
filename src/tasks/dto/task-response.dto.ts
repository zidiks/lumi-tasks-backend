import { ApiProperty } from '@nestjs/swagger';
import { TaskPriority, TaskStatus } from '@prisma/client';
import { ChecklistItemResponseDto } from './checklist-item-response.dto';

export class TaskResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ nullable: true })
  spaceId!: string | null;

  @ApiProperty()
  dueDate!: string;

  @ApiProperty({ enum: TaskStatus })
  status!: TaskStatus;

  @ApiProperty({ enum: TaskPriority })
  priority!: TaskPriority;

  @ApiProperty()
  isOverdue!: boolean;

  @ApiProperty({ type: ChecklistItemResponseDto, isArray: true })
  checklist!: ChecklistItemResponseDto[];
}
