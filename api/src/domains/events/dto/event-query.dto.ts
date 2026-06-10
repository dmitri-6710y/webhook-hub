export interface EventQueryDto {
  sourceId?: string;
  status?: 'received' | 'pending' | 'delivered' | 'failed';
  page?: number;
  limit?: number;
}
