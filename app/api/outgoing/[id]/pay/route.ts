import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { OutgoingService } from '@/services/outgoing.service';
import { FactoryDTO } from '@/dto/FactoryDTO';
import { errorWinston } from '@/lib/errors';

type Params = { params: Promise<{ id: string }> };

// POST /api/outgoing/:id/pay — оплатить
export async function POST(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;

    // Опциональный переход created → invoiced без оплаты: ?action=invoiced
    const action = req.nextUrl.searchParams.get('action');
    const invoice =
      action === 'invoiced'
        ? await OutgoingService.setInvoiced(id, user)
        : await OutgoingService.markPaid(id, user);

    return NextResponse.json(FactoryDTO.create(invoice));
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}