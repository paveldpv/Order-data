import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { IncomingService } from '@/services/incoming.service';
import { createIncomingSchema } from '@/schemas/validater/invoice.schema';
import { FactoryDTO } from '@/dto/FactoryDTO';
import { errorWinston } from '@/lib/errors';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const sp = req.nextUrl.searchParams;
    const result = await IncomingService.getList({
      page: Number(sp.get('page') || 1),
      q: sp.get('q') || undefined,
      status: sp.get('status') || undefined,
      date_from: sp.get('date_from') || undefined,
      date_to: sp.get('date_to') || undefined,
      user,
    });

    return NextResponse.json({
      ...result,
      items: result.items.map((i) => FactoryDTO.create(i)),
    });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const body = await req.json();
    const parsed = createIncomingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const invoice = await IncomingService.create(parsed.data, user);
    return NextResponse.json(FactoryDTO.create(invoice), { status: 201 });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}