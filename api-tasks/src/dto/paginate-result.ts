interface CreatePaginateResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export class PaginateResult<T> {
  readonly items: T[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;

  constructor(data: CreatePaginateResult<T>) {
    this.items = data.items;
    this.page = data.page;
    this.total = data.total;
    this.limit = data.limit;

    this.totalPages = Math.ceil(data.total / data.limit);
  }
}
