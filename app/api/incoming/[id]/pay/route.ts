import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { IncomingService } from '@/services/incoming.service';
import { FactoryDTO } from '@/dto/FactoryDTO';
import { errorWinston } from '@/lib/errors';

type Params = { params: Promise<{ id: string }> };

// POST /api/incoming/:id/pay — оплатить входящий счёт
export async function POST(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;
    const invoice = await IncomingService.markPaid(id, user);
    return NextResponse.json(FactoryDTO.create(invoice));
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}