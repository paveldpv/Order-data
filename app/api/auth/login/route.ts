import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { AuthService } from '@/services/auth.service';
import { loginSchema } from '@/schemas/validater/auth.schema';
import { errorWinston } from '@/lib/errors';

export async function POST(req: NextRequest) {
  try {
    await dbConnect();

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Обязательное поле' }, { status: 400 });
    }

    const result = await AuthService.login(parsed.data.username, parsed.data.password);
    return NextResponse.json(result);
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}