import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Limpiar datos existentes
  await prisma.producto.deleteMany();
  await prisma.proveedor.deleteMany();
  await prisma.tienda.deleteMany();

  // Crear tienda
  const tienda = await prisma.tienda.create({
    data: {
      nombre: 'Bodeguita Doña María',
      propietario: 'María García',
    },
  });

  // Crear proveedores
  const proveedores = await Promise.all([
    prisma.proveedor.create({
      data: {
        nombre: 'Distribuidora Los Andes',
        contacto: 'Carlos Mendoza',
        telefono: '51987654321',
        empresa: 'Distribuidora Los Andes S.A.C.',
      },
    }),
    prisma.proveedor.create({
      data: {
        nombre: 'Ferretería El Clavo',
        contacto: 'Lucía Paredes',
        telefono: '51976543210',
        empresa: 'Ferretería El Clavo E.I.R.L.',
      },
    }),
    prisma.proveedor.create({
      data: {
        nombre: 'Abarrotes San Martín',
        contacto: 'Roberto Sánchez',
        telefono: '51965432109',
        empresa: 'Abarrotes San Martín S.R.L.',
      },
    }),
    prisma.proveedor.create({
      data: {
        nombre: 'Bebidas La Fuente',
        contacto: 'Ana Quispe',
        telefono: '51954321098',
        empresa: 'Bebidas La Fuente S.A.',
      },
    }),
    prisma.proveedor.create({
      data: {
        nombre: 'Limpieza Total',
        contacto: 'Jorge Huamán',
        telefono: '51943210987',
        empresa: 'Limpieza Total E.I.R.L.',
      },
    }),
  ]);

  // Crear productos con distintos niveles de stock
  const productos = [
    // Productos con stock normal
    { nombre: 'Arroz Extra Bolsa 5kg', stockActual: 45, stockMinimo: 10, precio: 18.50, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Aceite Vegetal Botella 1L', stockActual: 30, stockMinimo: 8, precio: 8.90, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Azúcar Rubia Bolsa 1kg', stockActual: 55, stockMinimo: 15, precio: 4.20, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Fideos Spaghetti 500g', stockActual: 40, stockMinimo: 12, precio: 3.50, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Leche Evaporada Tarro 400g', stockActual: 60, stockMinimo: 20, precio: 4.80, categoria: 'Lácteos', proveedorId: proveedores[0].id },
    { nombre: 'Coca Cola Botella 2.5L', stockActual: 35, stockMinimo: 10, precio: 7.50, categoria: 'Bebidas', proveedorId: proveedores[3].id },
    { nombre: 'Agua Mineral Botella 1.5L', stockActual: 70, stockMinimo: 25, precio: 2.50, categoria: 'Bebidas', proveedorId: proveedores[3].id },
    { nombre: 'Jabón de Tocador Dove', stockActual: 25, stockMinimo: 8, precio: 6.90, categoria: 'Aseo Personal', proveedorId: proveedores[4].id },
    { nombre: 'Detergente Bolivar 500g', stockActual: 20, stockMinimo: 6, precio: 5.30, categoria: 'Limpieza', proveedorId: proveedores[4].id },
    { nombre: 'Cloro Lavandina 1L', stockActual: 18, stockMinimo: 5, precio: 3.80, categoria: 'Limpieza', proveedorId: proveedores[4].id },

    // Productos POR AGOTARSE (stock <= stockMinimo y > 0)
    { nombre: 'Atún Florida Lata 170g', stockActual: 4, stockMinimo: 8, precio: 5.60, categoria: 'Enlatados', proveedorId: proveedores[2].id },
    { nombre: 'Quaker Avena 400g', stockActual: 3, stockMinimo: 10, precio: 8.50, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Cerveza Pilsen Pack 6', stockActual: 2, stockMinimo: 6, precio: 22.00, categoria: 'Bebidas', proveedorId: proveedores[3].id },
    { nombre: 'Galletas Oreo Paquete', stockActual: 5, stockMinimo: 12, precio: 4.50, categoria: 'Galletas', proveedorId: proveedores[0].id },
    { nombre: 'Shampoo Pantene 400ml', stockActual: 1, stockMinimo: 5, precio: 14.90, categoria: 'Aseo Personal', proveedorId: proveedores[4].id },
    { nombre: 'Café Kirma 200g', stockActual: 2, stockMinimo: 6, precio: 12.00, categoria: 'Bebidas', proveedorId: proveedores[0].id },
    { nombre: 'Mantequilla La Lechera 200g', stockActual: 3, stockMinimo: 7, precio: 6.50, categoria: 'Lácteos', proveedorId: proveedores[0].id },

    // Productos AGOTADOS (stock = 0)
    { nombre: 'Papel Higiénico Rosy 4 Rollos', stockActual: 0, stockMinimo: 10, precio: 7.80, categoria: 'Aseo Personal', proveedorId: proveedores[4].id },
    { nombre: 'Mayonesa Hellmanns 400ml', stockActual: 0, stockMinimo: 6, precio: 9.20, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
    { nombre: 'Tubos LED 20W', stockActual: 0, stockMinimo: 8, precio: 8.50, categoria: 'Ferretería', proveedorId: proveedores[1].id },
    { nombre: 'Cemento Sol 42.5kg', stockActual: 0, stockMinimo: 5, precio: 28.00, categoria: 'Construcción', proveedorId: proveedores[1].id },
    { nombre: 'Arroz Bolsa 25kg', stockActual: 0, stockMinimo: 3, precio: 85.00, categoria: 'Abarrotes', proveedorId: proveedores[2].id },
  ];

  for (const producto of productos) {
    await prisma.producto.create({ data: producto });
  }

  console.log('✅ Seed completado exitosamente');
  console.log(`🏪 Tienda: ${tienda.nombre}`);
  console.log(`👥 Proveedores: ${proveedores.length}`);
  console.log(`📦 Productos: ${productos.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
