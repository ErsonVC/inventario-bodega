import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.producto.deleteMany();
  await prisma.proveedor.deleteMany();
  await prisma.tienda.deleteMany();

  const tienda = await prisma.tienda.create({
    data: { nombre: 'Bodeguita Doña María', propietario: 'María García' },
  });

  const proveedores = await Promise.all([
    prisma.proveedor.create({
      data: { nombre: 'Distribuidora Los Andes', contacto: 'Carlos Mendoza', telefono: '51987654321', empresa: 'Distribuidora Los Andes S.A.C.' },
    }),
    prisma.proveedor.create({
      data: { nombre: 'Ferretería El Clavo', contacto: 'Lucía Paredes', telefono: '51976543210', empresa: 'Ferretería El Clavo E.I.R.L.' },
    }),
    prisma.proveedor.create({
      data: { nombre: 'Abarrotes San Martín', contacto: 'Roberto Sánchez', telefono: '51965432109', empresa: 'Abarrotes San Martín S.R.L.' },
    }),
    prisma.proveedor.create({
      data: { nombre: 'Bebidas La Fuente', contacto: 'Ana Quispe', telefono: '51954321098', empresa: 'Bebidas La Fuente S.A.' },
    }),
    prisma.proveedor.create({
      data: { nombre: 'Limpieza Total', contacto: 'Jorge Huamán', telefono: '51943210987', empresa: 'Limpieza Total E.I.R.L.' },
    }),
  ]);

  const productos = [
    // ── Stock normal ──
    { nombre: 'Arroz Extra Bolsa 5kg', codigoBarras: 'ARB-001', stockActual: 45, stockMinimo: 10, precioCompra: 15.00, precioVenta: 18.50, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Aceite Vegetal Botella 1L', codigoBarras: 'ACE-002', stockActual: 30, stockMinimo: 8, precioCompra: 7.20, precioVenta: 8.90, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Azúcar Rubia Bolsa 1kg', codigoBarras: 'AZU-003', stockActual: 55, stockMinimo: 15, precioCompra: 3.40, precioVenta: 4.20, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Fideos Spaghetti 500g', codigoBarras: 'FID-004', stockActual: 40, stockMinimo: 12, precioCompra: 2.80, precioVenta: 3.50, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Leche Evaporada Tarro 400g', codigoBarras: 'LEC-005', stockActual: 60, stockMinimo: 20, precioCompra: 3.90, precioVenta: 4.80, categoria: 'Lácteos', proveedorId: proveedores[0].id },
    { nombre: 'Coca Cola Botella 2.5L', codigoBarras: 'BEB-006', stockActual: 35, stockMinimo: 10, precioCompra: 6.00, precioVenta: 7.50, categoria: 'Bebidas', proveedorId: proveedores[3].id },
    { nombre: 'Agua Mineral Botella 1.5L', codigoBarras: 'BEB-007', stockActual: 70, stockMinimo: 25, precioCompra: 1.80, precioVenta: 2.50, categoria: 'Bebidas', proveedorId: proveedores[3].id },
    { nombre: 'Jabón de Tocador Dove', codigoBarras: 'ASE-008', stockActual: 25, stockMinimo: 8, precioCompra: 5.50, precioVenta: 6.90, categoria: 'Aseo Personal', proveedorId: proveedores[4].id },
    { nombre: 'Detergente Bolivar 500g', codigoBarras: 'LIM-009', stockActual: 20, stockMinimo: 6, precioCompra: 4.20, precioVenta: 5.30, categoria: 'Limpieza', proveedorId: proveedores[4].id },
    { nombre: 'Cloro Lavandina 1L', codigoBarras: 'LIM-010', stockActual: 18, stockMinimo: 5, precioCompra: 2.90, precioVenta: 3.80, categoria: 'Limpieza', proveedorId: proveedores[4].id },

    // ── Por agotarse ──
    { nombre: 'Atún Florida Lata 170g', codigoBarras: 'ENL-011', stockActual: 4, stockMinimo: 8, precioCompra: 4.50, precioVenta: 5.60, categoria: 'Enlatados', proveedorId: proveedores[2].id },
    { nombre: 'Quaker Avena 400g', codigoBarras: 'ABR-012', stockActual: 3, stockMinimo: 10, precioCompra: 6.80, precioVenta: 8.50, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Cerveza Pilsen Pack 6', codigoBarras: 'BEB-013', stockActual: 2, stockMinimo: 6, precioCompra: 17.50, precioVenta: 22.00, categoria: 'Bebidas', proveedorId: proveedores[3].id },
    { nombre: 'Galletas Oreo Paquete', codigoBarras: 'GAL-014', stockActual: 5, stockMinimo: 12, precioCompra: 3.50, precioVenta: 4.50, categoria: 'Galletas', proveedorId: proveedores[0].id },
    { nombre: 'Shampoo Pantene 400ml', codigoBarras: 'ASE-015', stockActual: 1, stockMinimo: 5, precioCompra: 11.50, precioVenta: 14.90, categoria: 'Aseo Personal', proveedorId: proveedores[4].id },
    { nombre: 'Café Kirma 200g', codigoBarras: 'BEB-016', stockActual: 2, stockMinimo: 6, precioCompra: 9.50, precioVenta: 12.00, categoria: 'Bebidas', proveedorId: proveedores[0].id },
    { nombre: 'Mantequilla La Lechera 200g', codigoBarras: 'LAC-017', stockActual: 3, stockMinimo: 7, precioCompra: 5.20, precioVenta: 6.50, categoria: 'Lácteos', proveedorId: proveedores[0].id },

    // ── Agotados ──
    { nombre: 'Papel Higiénico Rosy 4 Rollos', codigoBarras: 'ASE-018', stockActual: 0, stockMinimo: 10, precioCompra: 6.20, precioVenta: 7.80, categoria: 'Aseo Personal', proveedorId: proveedores[4].id },
    { nombre: 'Mayonesa Hellmanns 400ml', codigoBarras: 'ABR-019', stockActual: 0, stockMinimo: 6, precioCompra: 7.30, precioVenta: 9.20, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Tubos LED 20W', codigoBarras: 'FER-020', stockActual: 0, stockMinimo: 8, precioCompra: 6.50, precioVenta: 8.50, categoria: 'Ferretería', proveedorId: proveedores[1].id },
    { nombre: 'Cemento Sol 42.5kg', codigoBarras: 'CON-021', stockActual: 0, stockMinimo: 5, precioCompra: 22.00, precioVenta: 28.00, categoria: 'Construcción', proveedorId: proveedores[1].id },
    { nombre: 'Arroz Bolsa 25kg', codigoBarras: 'ARB-022', stockActual: 0, stockMinimo: 3, precioCompra: 68.00, precioVenta: 85.00, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
  ];

  for (const producto of productos) {
    await prisma.producto.create({ data: producto });
  }

  console.log('✅ Seed completado');
  console.log(`🏪 ${tienda.nombre} | 👥 ${proveedores.length} proveedores | 📦 ${productos.length} productos`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());