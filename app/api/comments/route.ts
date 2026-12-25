import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { CommentService } from '@/services/comment.service';
import { commentSchema } from '@/schemas/validater/invoice.schema';
import { FactoryDTO } from '@/dto/FactoryDTO';
import { errorWinston } from '@/lib/errors';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const sp = req.nextUrl.searchParams;
    const invoice_type = sp.get('invoice_type') as 'outgoing' | 'incoming';
    const invoice_id = sp.get('invoice_id');

    if (!invoice_type || !invoice_id) {
      return NextResponse.json({ error: 'Нужны invoice_type и invoice_id' }, { status: 400 });
    }

    const items = await CommentService.getList(invoice_type, invoice_id);
    return NextResponse.json({ items: items.map((c) => FactoryDTO.create(c)) });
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
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const comment = await CommentService.create(parsed.data, user);
    return NextResponse.json(FactoryDTO.create(comment), { status: 201 });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}