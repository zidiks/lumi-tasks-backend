import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ChecklistItemResponseDto } from './dto/checklist-item-response.dto';
import { CreateChecklistItemDto } from './dto/create-checklist-item.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { UpdateChecklistItemDto } from './dto/update-checklist-item.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@ApiTags('tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  @ApiOkResponse({ type: TaskResponseDto, isArray: true })
  list(@CurrentUser() user: AuthenticatedUser): Promise<TaskResponseDto[]> {
    return this.tasks.list(user.userId);
  }

  @Get(':id')
  @ApiOkResponse({ type: TaskResponseDto })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<TaskResponseDto> {
    return this.tasks.findOne(user.userId, id);
  }

  @Post()
  @ApiOkResponse({ type: TaskResponseDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasks.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: TaskResponseDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasks.update(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOkResponse({ schema: { example: { ok: true } } })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<{ ok: true }> {
    return this.tasks.remove(user.userId, id);
  }

  @Post(':taskId/checklist')
  @ApiOkResponse({ type: ChecklistItemResponseDto })
  createChecklistItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
    @Body() dto: CreateChecklistItemDto,
  ): Promise<ChecklistItemResponseDto> {
    return this.tasks.createChecklistItem(user.userId, taskId, dto);
  }

  @Post(':taskId/checklist/:itemId')
  @ApiOkResponse({ type: ChecklistItemResponseDto })
  createChecklistItemWithId(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
    @Param('itemId') itemId: string,
    @Body() dto: CreateChecklistItemDto,
  ): Promise<ChecklistItemResponseDto> {
    return this.tasks.createChecklistItem(user.userId, taskId, dto, itemId);
  }

  @Patch(':taskId/checklist/:itemId')
  @ApiOkResponse({ type: ChecklistItemResponseDto })
  updateChecklistItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateChecklistItemDto,
  ): Promise<ChecklistItemResponseDto> {
    return this.tasks.updateChecklistItem(user.userId, taskId, itemId, dto);
  }

  @Delete(':taskId/checklist/:itemId')
  @ApiOkResponse({ schema: { example: { ok: true } } })
  removeChecklistItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
    @Param('itemId') itemId: string,
  ): Promise<{ ok: true }> {
    return this.tasks.removeChecklistItem(user.userId, taskId, itemId);
  }
}
