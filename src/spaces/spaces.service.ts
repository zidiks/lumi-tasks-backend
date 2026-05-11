import { Injectable, NotFoundException } from '@nestjs/common';
import { Space, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSpaceDto } from './dto/create-space.dto';
import { SpaceResponseDto } from './dto/space-response.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(ownerId: string): Promise<SpaceResponseDto[]> {
    const spaces = await this.prisma.space.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'asc' },
    });
    return Promise.all(spaces.map((space) => this.toResponse(space)));
  }

  async findOne(ownerId: string, id: string): Promise<SpaceResponseDto> {
    const space = await this.findOwnedSpace(ownerId, id);
    return this.toResponse(space);
  }

  async create(
    ownerId: string,
    dto: CreateSpaceDto,
  ): Promise<SpaceResponseDto> {
    const space = await this.prisma.space.create({
      data: {
        ownerId,
        title: dto.title.trim(),
        description: dto.description?.trim() ?? '',
        colorValue:
          dto.colorValue === undefined ? undefined : BigInt(dto.colorValue),
        iconKey: dto.iconKey?.trim(),
      },
    });
    return this.toResponse(space);
  }

  async update(
    ownerId: string,
    id: string,
    dto: UpdateSpaceDto,
  ): Promise<SpaceResponseDto> {
    await this.findOwnedSpace(ownerId, id);
    const space = await this.prisma.space.update({
      where: { id },
      data: {
        title: dto.title?.trim(),
        description: dto.description?.trim(),
        colorValue:
          dto.colorValue === undefined ? undefined : BigInt(dto.colorValue),
        iconKey: dto.iconKey?.trim(),
      },
    });
    return this.toResponse(space);
  }

  async remove(ownerId: string, id: string): Promise<{ ok: true }> {
    await this.findOwnedSpace(ownerId, id);
    await this.prisma.space.delete({ where: { id } });
    return { ok: true };
  }

  async assertOwnedSpace(ownerId: string, id: string): Promise<void> {
    await this.findOwnedSpace(ownerId, id);
  }

  private async findOwnedSpace(ownerId: string, id: string): Promise<Space> {
    const space = await this.prisma.space.findFirst({
      where: { id, ownerId },
    });
    if (!space) {
      throw new NotFoundException('Space not found');
    }
    return space;
  }

  private async toResponse(space: Space): Promise<SpaceResponseDto> {
    const [taskCount, completedCount] = await Promise.all([
      this.prisma.task.count({ where: { spaceId: space.id } }),
      this.prisma.task.count({
        where: { spaceId: space.id, status: TaskStatus.done },
      }),
    ]);

    return {
      id: space.id,
      title: space.title,
      description: space.description,
      colorValue: Number(space.colorValue),
      iconKey: space.iconKey,
      taskCount,
      completedCount,
    };
  }
}
