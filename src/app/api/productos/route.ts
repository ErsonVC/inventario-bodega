import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const busqueda = searchParams.get('q')?.toLowerCase() || '';
    const categoria = searchParams.get('categoria') || '';
    const estado = searchParams.get('estado') || '';

    const todosLosProductos = await db.producto.findMany({
      include: { proveedor: true },
      orderBy: { nombre: 'asc' },
    });

    let productos = todosLosProductos;

    if (busqueda) {
      productos = productos.filter(
        (p) =>
          p.nombre.toLowerCase().includes(busqueda) ||
          (p.codigoBarras && p.codigoBarras.toLowerCase().includes(busqueda)) ||
          p.proveedor.contacto.toLowerCase().includes(busqueda) ||
          p.proveedor.empresa.toLowerCase().includes(busqueda) ||
          (p.categoria && p.categoria.toLowerCase().includes(busqueda))
      );
    }
    if (categoria && categoria !== 'todas') {
      productos = productos.filter((p) => p.categoria === categoria);
    }
    if (estado === 'agotado') {
      productos = productos.filter((p) => p.stockActual === 0);
    } else if (estado === 'bajo') {
      productos = productos.filter((p) => p.stockActual > 0 && p.stockActual <= p.stockMinimo);
    } else if (estado === 'normal') {
      productos = productos.filter((p) => p.stockActual > p.stockMinimo);
    }

    const categorias = [...new Set(todosLosProductos.map((p) => p.categoria).filter((c): c is string => !!c))].sort();

    const statsPorCategoria = categorias.map((cat) => {
      const productosCat = todosLosProductos.filter((p) => p.categoria === cat);
      return { categoria: cat, total: productosCat.length, enRiesgo: productosCat.filter((p) => p.stockActual <= p.stockMinimo).length };
    });

    return NextResponse.json({
      productos: productos.map((p) => ({
        id: p.id, nombre: p.nombre, codigoBarras: p.codigoBarras, stockActual: p.stockActual,
        stockMinimo: p.stockMinimo, precioCompra: p.precioCompra, precioVenta: p.precioVenta,
        categoria: p.categoria,
        estado: p.stockActual === 0 ? 'AGOTADO' as const : p.stockActual <= p.stockMinimo ? 'POR_AGOTARSE' as const : 'NORMAL' as const,
        proveedor: { id: p.proveedor.id, nombre: p.proveedor.nombre, contacto: p.proveedor.contacto, telefono: p.proveedor.telefono, empresa: p.proveedor.empresa },
      })),
      categorias, statsPorCategoria, totalFiltrados: productos.length,
    });
  } catch (error) {
    console.error('Error al obtener productos:', error);
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { nombre, codigoBarras, stockActual, stockMinimo, precioCompra, precioVenta, categoria, proveedorId } = body;

    if (!nombre?.trim() || !proveedorId) {
      return NextResponse.json({ error: 'Nombre y Proveedor son obligatorios' }, { status: 400 });
    }
    if (typeof stockActual !== 'number' || stockActual < 0) {
      return NextResponse.json({ error: 'Stock actual inválido' }, { status: 400 });
    }
    if (typeof stockMinimo !== 'number' || stockMinimo < 0) {
      return NextResponse.json({ error: 'Stock mínimo inválido' }, { status: 400 });
    }
    if (typeof precioCompra !== 'number' || precioCompra < 0) {
      return NextResponse.json({ error: 'Precio de compra inválido' }, { status: 400 });
    }
    if (typeof precioVenta !== 'number' || precioVenta < 0) {
      return NextResponse.json({ error: 'Precio de venta inválido' }, { status: 400 });
    }

    const producto = await db.producto.create({
      data: {
        nombre: nombre.trim(),
        codigoBarras: codigoBarras?.trim() || null,
        stockActual, stockMinimo, precioCompra, precioVenta,
        categoria: categoria?.trim() || null,
        proveedorId,
      },
      include: { proveedor: true },
    });

    return NextResponse.json(producto, { status: 201 });
  } catch (error) {
    console.error('Error al crear producto:', error);
    return NextResponse.json({ error: 'Error al crear producto' }, { status: 500 });
  }
}