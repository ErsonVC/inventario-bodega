import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { nombre, contacto, telefono, empresa } = body;

    if (!nombre?.trim() || !contacto?.trim() || !telefono?.trim() || !empresa?.trim()) {
      return NextResponse.json({ error: 'Todos los campos son obligatorios' }, { status: 400 });
    }

    const proveedor = await db.proveedor.update({
      where: { id },
      data: { nombre: nombre.trim(), contacto: contacto.trim(), telefono: telefono.trim(), empresa: empresa.trim() },
    });

    return NextResponse.json(proveedor);
  } catch (error) {
    console.error('Error al actualizar proveedor:', error);
    return NextResponse.json({ error: 'No se pudo actualizar' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    // Verificar si tiene productos asociados
    const productosCount = await db.producto.count({ where: { proveedorId: id } });
    if (productosCount > 0) {
      return NextResponse.json(
        { error: `No se puede eliminar: tiene ${productosCount} producto(s) asociado(s). Elimine los productos primero.` },
        { status: 409 }
      );
    }
    await db.proveedor.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error al eliminar proveedor:', error);
    return NextResponse.json({ error: 'No se pudo eliminar' }, { status: 500 });
  }
}