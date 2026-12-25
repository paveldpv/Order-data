import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { getAuth } from '@/lib/auth';
import { AuthService } from '@/services/auth.service';
import { FileService } from '@/services/file.service';
import { RequisiteService } from '@/services/requisite.service';
import { FactoryDTO } from '@/dto/FactoryDTO';
import { errorWinston } from '@/lib/errors';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const items = await RequisiteService.getList();
    return NextResponse.json({
      items: items.map((r: any) => FactoryDTO.toRequisite(r, r.file)),
    });
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}

// POST /api/requisites — multipart: загрузить файл реквизитов
export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    const { user, password } = getAuth(req);
    await AuthService.verify(user, password);

    const form = await req.formData();
    const file = form.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Файл не передан' }, { status: 400 });
    }

    // Сначала сохраняем сам файл
    const fileDoc = await FileService.saveOne(file, user, 'requisite');
    // Потом создаём ссылку-реквизит
    const requisite = await RequisiteService.create(String(fileDoc._id), user);

    return NextResponse.json(
      FactoryDTO.toRequisite(requisite, fileDoc),
      { status: 201 }
    );
  } catch (error) {
    return errorWinston.toResponse(error);
  }
}