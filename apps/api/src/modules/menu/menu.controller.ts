import { Controller, Get } from '@nestjs/common';
import { MenuService } from './menu.service';

@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get('categories')
  getCategories() {
    return { success: true, data: this.menuService.getCategories(), meta: { requestId: 'req-menu-categories' } };
  }

  @Get('items')
  getItems() {
    return { success: true, data: this.menuService.getItems(), meta: { requestId: 'req-menu-items' } };
  }
}
