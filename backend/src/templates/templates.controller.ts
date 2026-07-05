import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards, NotFoundException } from '@nestjs/common';
import { TemplatesService } from './templates.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('templates')
@UseGuards(JwtAuthGuard)
export class TemplatesController {
  constructor(private templates: TemplatesService) {}

  @Get()
  findAll(@Query('search') search?: string, @Query('category') category?: string) {
    return this.templates.findAll(search, category);
  }

  @Get('categories')
  categories() {
    return this.templates.categories();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const items = await this.templates.findAll();
    const t = items.find((x) => x.id === id);
    if (!t) throw new NotFoundException('Шаблон не найден');
    return t;
  }

  @Post()
  create(@Body() body: { title: string; body: string; category?: string; shortcut?: string }) {
    return this.templates.create(body);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: { title?: string; body?: string; category?: string; shortcut?: string }) {
    return this.templates.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.templates.remove(id);
  }

  // Превью: подстановка переменных в шаблон (для UI перед отправкой)
  @Post(':id/render')
  async render(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { vars: Record<string, string> },
  ) {
    const items = await this.templates.findAll();
    const t = items.find((x) => x.id === id);
    if (!t) throw new NotFoundException('Шаблон не найден');
    return { rendered: this.templates.render(t.body, body.vars || {}) };
  }
}
