import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { RequisiteService } from '@/services/requisite.service';
import { errorWinston } from '@/lib/errors';

type Params = { params: Promise<{ id: string }> };

// DELETE /api/requisites/:id
export async function DELETE(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;
    await RequisiteService.remove(id, user);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}