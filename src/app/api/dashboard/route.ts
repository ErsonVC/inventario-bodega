import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Obtener todos los productos con su proveedor
    const todosLosProductos = await db.producto.findMany({
      include: {
        proveedor: true,
      },
      orderBy: { nombre: 'asc' },
    });

    // KPI 1: Total de productos únicos
    const totalProductos = todosLosProductos.length;

    // KPI 2: Total de proveedores aliados
    const proveedoresSet = new Set(todosLosProductos.map((p) => p.proveedorId));
    const totalProveedores = proveedoresSet.size;

    // KPI 3 + Alertas: Filtrar productos con stock bajo o agotado
    const productosConStockBajo = todosLosProductos
      .filter(
        (p) => p.stockActual === 0 || p.stockActual <= p.stockMinimo
      )
      .sort((a, b) => a.stockActual - b.stockActual || a.nombre.localeCompare(b.nombre));

    const alertasCriticas = productosConStockBajo.length;
    const productosSaludables = totalProductos - alertasCriticas;

    // Obtener info de la tienda
    const tienda = await db.tienda.findFirst({
      where: { nombre: 'Bodeguita Doña María' },
    });

    // Transformar las alertas para el frontend
    const alertas = productosConStockBajo.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      stockActual: p.stockActual,
      stockMinimo: p.stockMinimo,
      precio: p.precio,
      categoria: p.categoria,
      estado:
        p.stockActual === 0
          ? ('AGOTADO' as const)
          : ('POR_AGOTARSE' as const),
      proveedor: {
        nombre: p.proveedor.nombre,
        contacto: p.proveedor.contacto,
        telefono: p.proveedor.telefono,
        empresa: p.proveedor.empresa,
      },
    }));

    return NextResponse.json({
      kpis: {
        totalProductos,
        totalProveedores,
        alertasCriticas,
        productosSaludables,
      },
      alertas,
      tienda: tienda
        ? { nombre: tienda.nombre, propietario: tienda.propietario }
        : { nombre: 'Mi Tienda', propietario: 'Propietario' },
    });
  } catch (error) {
    console.error('Error al obtener datos del dashboard:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}