import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updateData: Record<string, unknown> = {};
    const allowedFields = ['nombre', 'codigoBarras', 'stockActual', 'stockMinimo', 'precioCompra', 'precioVenta', 'categoria', 'proveedorId'];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = field === 'nombre' || field === 'codigoBarras' || field === 'categoria'
          ? (body[field] as string)?.trim() || null
          : body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No hay campos para actualizar' }, { status: 400 });
    }

    const producto = await db.producto.update({
      where: { id },
      data: updateData,
      include: { proveedor: true },
    });

    return NextResponse.json(producto);
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    return NextResponse.json({ error: 'No se pudo actualizar' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await db.producto.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    return NextResponse.json({ error: 'No se pudo eliminar' }, { status: 500 });
  }
}