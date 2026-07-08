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

    // Filtro de búsqueda
    if (busqueda) {
      productos = productos.filter(
        (p) =>
          p.nombre.toLowerCase().includes(busqueda) ||
          p.proveedor.contacto.toLowerCase().includes(busqueda) ||
          p.proveedor.empresa.toLowerCase().includes(busqueda) ||
          (p.categoria && p.categoria.toLowerCase().includes(busqueda))
      );
    }

    // Filtro de categoría
    if (categoria) {
      productos = productos.filter((p) => p.categoria === categoria);
    }

    // Filtro de estado de stock
    if (estado === 'agotado') {
      productos = productos.filter((p) => p.stockActual === 0);
    } else if (estado === 'bajo') {
      productos = productos.filter(
        (p) => p.stockActual > 0 && p.stockActual <= p.stockMinimo
      );
    } else if (estado === 'normal') {
      productos = productos.filter((p) => p.stockActual > p.stockMinimo);
    }

    // Obtener categorías únicas
    const categorias = [
      ...new Set(
        todosLosProductos
          .map((p) => p.categoria)
          .filter((c): c is string => !!c)
      ),
    ].sort();

    // Estadísticas por categoría
    const statsPorCategoria = categorias.map((cat) => {
      const productosCat = todosLosProductos.filter(
        (p) => p.categoria === cat
      );
      return {
        categoria: cat,
        total: productosCat.length,
        enRiesgo: productosCat.filter(
          (p) => p.stockActual <= p.stockMinimo
        ).length,
      };
    });

    return NextResponse.json({
      productos: productos.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        descripcion: p.descripcion,
        stockActual: p.stockActual,
        stockMinimo: p.stockMinimo,
        precio: p.precio,
        categoria: p.categoria,
        estado:
          p.stockActual === 0
            ? 'AGOTADO'
            : p.stockActual <= p.stockMinimo
              ? 'POR_AGOTARSE'
              : 'NORMAL',
        proveedor: {
          nombre: p.proveedor.nombre,
          contacto: p.proveedor.contacto,
          telefono: p.proveedor.telefono,
          empresa: p.proveedor.empresa,
        },
      })),
      categorias,
      statsPorCategoria,
      totalFiltrados: productos.length,
    });
  } catch (error) {
    console.error('Error al obtener productos:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}