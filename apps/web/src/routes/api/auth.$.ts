import { auth } from '../../server/auth';

export const APIRoute = {
  GET: async ({ request }: { request: Request }) => auth.handler(request),
  POST: async ({ request }: { request: Request }) => auth.handler(request),
};
