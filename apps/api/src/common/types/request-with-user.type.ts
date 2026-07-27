export type RequestWithUser = {
  user?: {
    id: string;
    role: string;
    tenantId?: string;
  };
};
