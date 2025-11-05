// Category repository - abstraction layer for category data
import type { Category } from "../features/settings/types"

export const categoryRepository = {
  async getAll(): Promise<Category[]> {
    // TODO: Implement category fetching
    return []
  },

  async save(category: Category): Promise<void> {
    // TODO: Implement category saving
  },

  async delete(categoryName: string): Promise<void> {
    // TODO: Implement category deletion
  },
}
