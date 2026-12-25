import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { FileService } from '@/services/file.service';
import { OutgoingService } from '@/services/outgoing.service';
import { FactoryDTO } from '@/dto/FactoryDTO';
import { errorWinston } from '@/lib/errors';

type Params = { params: Promise<{ id: string }> };

// POST /api/outgoing/:id/files — multipart, до 10 файлов
export async function POST(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;
    const form = await req.formData();
    const files = form.getAll('files').filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: 'Файлы не переданы' }, { status: 400 });
    }

    const invoice = await FileService.attachToOutgoing(id, files, user);
    return NextResponse.json(FactoryDTO.create(invoice));
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}