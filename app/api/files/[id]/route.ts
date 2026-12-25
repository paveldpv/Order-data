import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { FileService } from '@/services/file.service';
import { errorWinston } from '@/lib/errors';

type Params = { params: Promise<{ id: string }> };

// POST /api/files/:id — отдать файл (blob), авторизация заголовками
export async function POST(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;
    const { buffer, mime_type, original_name } = await FileService.readStored(id);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': mime_type,
        'Content-Disposition': `inline; filename="${encodeURIComponent(original_name ?? id)}"`,
      },
    });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}

// DELETE /api/files/:id — удалить файл
export async function DELETE(req: NextRequest, ctx: Params) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const { id } = await ctx.params;
    await FileService.remove(id, user);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}