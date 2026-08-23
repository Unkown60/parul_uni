import { NextRequest } from 'next/server';
import { getRedis, SESSION_PREFIX } from './store';

export async function validateSession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get('pu_session')?.value;
  if (!token) return false;
  const exists = await getRedis().exists(`${SESSION_PREFIX}${token}`);
  return exists === 1;
}
