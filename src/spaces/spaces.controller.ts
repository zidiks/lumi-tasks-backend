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
import { CreateSpaceDto } from './dto/create-space.dto';
import { SpaceResponseDto } from './dto/space-response.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';
import { SpacesService } from './spaces.service';

@ApiTags('spaces')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('spaces')
export class SpacesController {
  constructor(private readonly spaces: SpacesService) {}

  @Get()
  @ApiOkResponse({ type: SpaceResponseDto, isArray: true })
  list(@CurrentUser() user: AuthenticatedUser): Promise<SpaceResponseDto[]> {
    return this.spaces.list(user.userId);
  }

  @Get(':id')
  @ApiOkResponse({ type: SpaceResponseDto })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<SpaceResponseDto> {
    return this.spaces.findOne(user.userId, id);
  }

  @Post()
  @ApiOkResponse({ type: SpaceResponseDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSpaceDto,
  ): Promise<SpaceResponseDto> {
    return this.spaces.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: SpaceResponseDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateSpaceDto,
  ): Promise<SpaceResponseDto> {
    return this.spaces.update(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOkResponse({ schema: { example: { ok: true } } })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<{ ok: true }> {
    return this.spaces.remove(user.userId, id);
  }
}
