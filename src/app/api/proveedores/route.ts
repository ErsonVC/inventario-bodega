import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const proveedores = await db.proveedor.findMany({
      include: { _count: { select: { productos: true } } },
      orderBy: { nombre: 'asc' },
    });
    return NextResponse.json(proveedores);
  } catch (error) {
    console.error('Error al obtener proveedores:', error);
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { nombre, contacto, telefono, empresa } = body;

    if (!nombre?.trim() || !contacto?.trim() || !telefono?.trim() || !empresa?.trim()) {
      return NextResponse.json({ error: 'Todos los campos son obligatorios' }, { status: 400 });
    }

    const proveedor = await db.proveedor.create({
      data: { nombre: nombre.trim(), contacto: contacto.trim(), telefono: telefono.trim(), empresa: empresa.trim() },
    });

    return NextResponse.json(proveedor, { status: 201 });
  } catch (error) {
    console.error('Error al crear proveedor:', error);
    return NextResponse.json({ error: 'Error al crear proveedor' }, { status: 500 });
  }
}