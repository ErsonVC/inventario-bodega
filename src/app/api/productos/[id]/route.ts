import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { stockActual } = body;

    if (typeof stockActual !== 'number' || stockActual < 0) {
      return NextResponse.json(
        { error: 'El stock debe ser un número positivo' },
        { status: 400 }
      );
    }

    const producto = await db.producto.update({
      where: { id },
      data: { stockActual },
      include: { proveedor: true },
    });

    return NextResponse.json({
      id: producto.id,
      nombre: producto.nombre,
      stockActual: producto.stockActual,
      stockMinimo: producto.stockMinimo,
      estado:
        producto.stockActual === 0
          ? 'AGOTADO'
          : producto.stockActual <= producto.stockMinimo
            ? 'POR_AGOTARSE'
            : 'NORMAL',
    });
  } catch (error) {
    console.error('Error al actualizar stock:', error);
    return NextResponse.json(
      { error: 'No se pudo actualizar el stock' },
      { status: 500 }
    );
  }
}