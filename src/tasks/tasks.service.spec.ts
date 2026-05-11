import { NotFoundException } from '@nestjs/common';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
  function createService() {
    const prisma = {
      task: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      checklistItem: {
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    const spaces = { assertOwnedSpace: jest.fn() };
    const service = new TasksService(prisma as never, spaces as never);
    return { service, prisma, spaces };
  }

  it('does not expose another owner task', async () => {
    const { service, prisma } = createService();
    prisma.task.findFirst.mockResolvedValue(null);

    await expect(service.findOne('owner-a', 'task-b')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.task.findFirst).toHaveBeenCalledWith({
      where: { id: 'task-b', ownerId: 'owner-a' },
      include: { checklist: { orderBy: { createdAt: 'asc' } } },
    });
  });

  it('checks space ownership before creating a task in a space', async () => {
    const { service, prisma, spaces } = createService();
    prisma.task.create.mockResolvedValue({
      id: 'task-id',
      ownerId: 'owner-a',
      spaceId: 'space-id',
      title: 'Plan',
      description: '',
      dueDate: new Date(),
      status: 'todo',
      priority: 'medium',
      createdAt: new Date(),
      updatedAt: new Date(),
      checklist: [],
    });

    await service.create('owner-a', {
      title: 'Plan',
      spaceId: 'space-id',
    });

    expect(spaces.assertOwnedSpace).toHaveBeenCalledWith('owner-a', 'space-id');
  });

  it('does not update another owner checklist item', async () => {
    const { service, prisma } = createService();
    prisma.checklistItem.findFirst.mockResolvedValue(null);

    await expect(
      service.updateChecklistItem('owner-a', 'task-id', 'item-id', {
        isDone: true,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
