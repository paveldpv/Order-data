import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { OutgoingService } from '@/services/outgoing.service';
import { updateOutgoingSchema } from '@/schemas/validater/invoice.schema';
import { FactoryDTO } from '@/dto/FactoryDTO';
import { errorWinston } from '@/lib/errors';

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;
    const invoice = await OutgoingService.getById(id);
    return NextResponse.json(FactoryDTO.create(invoice));
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}

export async function PATCH(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = updateOutgoingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const invoice = await OutgoingService.update(id, parsed.data, user);
    return NextResponse.json(FactoryDTO.create(invoice));
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}

export async function DELETE(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;
    const invoice = await OutgoingService.remove(id, user);
    return NextResponse.json({ ok: true, id: String((invoice as any)._id) });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}