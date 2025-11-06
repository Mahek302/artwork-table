export class SelectionManager {
  private selectedIds: Set<number> = new Set();

  selectCount(count: number): void {
    this.selectedIds.clear();
    for (let i = 1; i <= count; i++) {
      this.selectedIds.add(i);
    }
  }

  toggleSelection(id: number): void {
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  getSelection(): Set<number> {
    return new Set(this.selectedIds);
  }

  clear(): void {
    this.selectedIds.clear();
  }

  isPageSelected(pageIds: number[]): boolean {
    return pageIds.length > 0 && pageIds.every(id => this.selectedIds.has(id));
  }
}