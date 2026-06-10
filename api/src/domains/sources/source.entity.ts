export type Source = {
  id: string;
  name: string;
  secret: string | null;
  subscriberUrl: string;
  hasSecret: boolean;
  createdAt: string;
}