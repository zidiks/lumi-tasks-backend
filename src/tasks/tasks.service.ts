import { Injectable, NotFoundException } from '@nestjs/common';
import { ChecklistItem, Task, TaskPriority, TaskStatus } from '@prisma/client';
import { toIsoDate } from '../common/iso-date';
import { PrismaService } from '../prisma/prisma.service';
import { SpacesService } from '../spaces/spaces.service';
import { ChecklistItemResponseDto } from './dto/checklist-item-response.dto';
import { CreateChecklistItemDto } from './dto/create-checklist-item.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { UpdateChecklistItemDto } from './dto/update-checklist-item.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

type TaskWithChecklist = Task & { checklist: ChecklistItem[] };

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly spaces: SpacesService,
  ) {}

  async list(ownerId: string): Promise<TaskResponseDto[]> {
    const tasks = await this.prisma.task.findMany({
      where: { ownerId },
      include: { checklist: { orderBy: { createdAt: 'asc' } } },
      orderBy: [{ status: 'asc' }, { priority: 'desc' }, { dueDate: 'asc' }],
    });
    return tasks.map((task) => this.toResponse(task));
  }

  async findOne(ownerId: string, id: string): Promise<TaskResponseDto> {
    const task = await this.findOwnedTask(ownerId, id);
    return this.toResponse(task);
  }

  async create(ownerId: string, dto: CreateTaskDto): Promise<TaskResponseDto> {
    await this.assertSpace(dto.spaceId, ownerId);
    const task = await this.prisma.task.create({
      data: {
        ownerId,
        title: dto.title.trim(),
        description: dto.description?.trim() ?? '',
        spaceId: dto.spaceId ?? null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : new Date(),
        status: dto.status ?? TaskStatus.todo,
        priority: dto.priority ?? TaskPriority.medium,
      },
      include: { checklist: { orderBy: { createdAt: 'asc' } } },
    });
    return this.toResponse(task);
  }

  async update(
    ownerId: string,
    id: string,
    dto: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    await this.findOwnedTask(ownerId, id);
    await this.assertSpace(dto.spaceId, ownerId);

    const task = await this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title?.trim(),
        description: dto.description?.trim(),
        spaceId: dto.spaceId === undefined ? undefined : dto.spaceId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        status: dto.status,
        priority: dto.priority,
      },
      include: { checklist: { orderBy: { createdAt: 'asc' } } },
    });
    return this.toResponse(task);
  }

  async remove(ownerId: string, id: string): Promise<{ ok: true }> {
    await this.findOwnedTask(ownerId, id);
    await this.prisma.task.delete({ where: { id } });
    return { ok: true };
  }

  async createChecklistItem(
    ownerId: string,
    taskId: string,
    dto: CreateChecklistItemDto,
    itemId?: string,
  ): Promise<ChecklistItemResponseDto> {
    await this.findOwnedTask(ownerId, taskId);
    const item = await this.prisma.checklistItem.create({
      data: {
        id: itemId,
        taskId,
        title: dto.title.trim(),
        isDone: dto.isDone ?? false,
      },
    });
    return this.checklistToResponse(item);
  }

  async updateChecklistItem(
    ownerId: string,
    taskId: string,
    itemId: string,
    dto: UpdateChecklistItemDto,
  ): Promise<ChecklistItemResponseDto> {
    await this.findOwnedChecklistItem(ownerId, taskId, itemId);
    const item = await this.prisma.checklistItem.update({
      where: { id: itemId },
      data: {
        title: dto.title?.trim(),
        isDone: dto.isDone,
      },
    });
    return this.checklistToResponse(item);
  }

  async removeChecklistItem(
    ownerId: string,
    taskId: string,
    itemId: string,
  ): Promise<{ ok: true }> {
    await this.findOwnedChecklistItem(ownerId, taskId, itemId);
    await this.prisma.checklistItem.delete({ where: { id: itemId } });
    return { ok: true };
  }

  private async findOwnedTask(
    ownerId: string,
    id: string,
  ): Promise<TaskWithChecklist> {
    const task = await this.prisma.task.findFirst({
      where: { id, ownerId },
      include: { checklist: { orderBy: { createdAt: 'asc' } } },
    });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }

  private async findOwnedChecklistItem(
    ownerId: string,
    taskId: string,
    itemId: string,
  ): Promise<ChecklistItem> {
    const item = await this.prisma.checklistItem.findFirst({
      where: {
        id: itemId,
        taskId,
        task: { ownerId },
      },
    });
    if (!item) {
      throw new NotFoundException('Checklist item not found');
    }
    return item;
  }

  private async assertSpace(
    spaceId: string | null | undefined,
    ownerId: string,
  ): Promise<void> {
    if (spaceId) {
      await this.spaces.assertOwnedSpace(ownerId, spaceId);
    }
  }

  private toResponse(task: TaskWithChecklist): TaskResponseDto {
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      spaceId: task.spaceId,
      dueDate: toIsoDate(task.dueDate),
      status: task.status,
      priority: task.priority,
      isOverdue: task.dueDate.getTime() < Date.now() && task.status !== 'done',
      checklist: task.checklist.map((item) => this.checklistToResponse(item)),
    };
  }

  private checklistToResponse(item: ChecklistItem): ChecklistItemResponseDto {
    return {
      id: item.id,
      title: item.title,
      isDone: item.isDone,
    };
  }
}
