import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';

const mockGetUser = vi.fn();
const mockRpc = vi.fn();
const mockUpdateUser = vi.fn();
const mockFrom = vi.fn();

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: async () => ({
    auth: {
      getUser: mockGetUser,
      updateUser: mockUpdateUser,
    },
    rpc: mockRpc,
    from: mockFrom,
  }),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => {
    throw new Error('Admin client mocked off');
  },
}));

import { GET, POST } from '@/app/api/credits/route';

describe('Restriction des recharges gratuites /api/credits', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateUser.mockResolvedValue({ data: {}, error: null });
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { balance: 1 }, error: null }),
        }),
      }),
      insert: () => ({
        select: () => ({
          maybeSingle: async () => ({ data: { balance: 1 }, error: null }),
        }),
      }),
    });
  });

  afterEach(() => {
    delete process.env.ADMIN_EMAILS;
  });

  it('renvoie 401 sur POST /api/credits si non authentifié', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: new Error('No session') });
    const req = new Request('http://localhost/api/credits', {
      method: 'POST',
      body: JSON.stringify({ amount: 10 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('bloque POST /api/credits (HTTP 403) et retourne canFreeTest=false pour un utilisateur normal', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u-1', email: 'candidat@example.com', user_metadata: { credits_balance: 0 } } },
      error: null,
    });
    mockRpc.mockImplementation(async (fn: string) => {
      if (fn === 'is_app_admin') return { data: false, error: null };
      if (fn === 'get_or_create_user_credits') return { data: 0, error: null };
      return { data: null, error: null };
    });

    const getRes = await GET();
    expect(getRes.status).toBe(200);
    const getBody = await getRes.json();
    expect(getBody.canFreeTest).toBe(false);

    const postReq = new Request('http://localhost/api/credits', {
      method: 'POST',
      body: JSON.stringify({ amount: 10 }),
    });
    const postRes = await POST(postReq);
    expect(postRes.status).toBe(403);
  });

  it('autorise GET (canFreeTest=true) et POST /api/credits pour fatou442@gmail.com', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u-fatou', email: '  Fatou442@Gmail.com ', user_metadata: { credits_balance: 1 } } },
      error: null,
    });
    mockRpc.mockImplementation(async (fn: string) => {
      if (fn === 'is_app_admin') return { data: false, error: null };
      if (fn === 'get_or_create_user_credits') return { data: 1, error: null };
      return { data: null, error: null };
    });

    const getRes = await GET();
    const getBody = await getRes.json();
    expect(getBody.canFreeTest).toBe(true);

    const postReq = new Request('http://localhost/api/credits', {
      method: 'POST',
      body: JSON.stringify({ amount: 20 }),
    });
    const postRes = await POST(postReq);
    expect(postRes.status).toBe(200);
    const postBody = await postRes.json();
    expect(postBody.added).toBe(20);
    expect(postBody.balance).toBe(21);
  });

  it('autorise GET (canFreeTest=true) et POST /api/credits pour un e-mail administrateur', async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'u-admin', email: 'admin@prepascampus.com', user_metadata: { credits_balance: 2 } } },
      error: null,
    });
    mockRpc.mockImplementation(async (fn: string) => {
      if (fn === 'is_app_admin') return { data: true, error: null };
      if (fn === 'get_or_create_user_credits') return { data: 2, error: null };
      return { data: null, error: null };
    });

    const getRes = await GET();
    const getBody = await getRes.json();
    expect(getBody.canFreeTest).toBe(true);

    const postReq = new Request('http://localhost/api/credits', {
      method: 'POST',
      body: JSON.stringify({ amount: 10 }),
    });
    const postRes = await POST(postReq);
    expect(postRes.status).toBe(200);
    const postBody = await postRes.json();
    expect(postBody.balance).toBe(12);
  });
});
