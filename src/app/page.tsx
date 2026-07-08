'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  Users,
  AlertTriangle,
  Phone,
  MessageCircle,
  Store,
  TrendingDown,
  ShoppingCart,
  RefreshCw,
  CircleAlert,
  X,
  Search,
  Filter,
  CheckCircle2,
  Pencil,
  Send,
  LayoutGrid,
  BarChart3,
  ClipboardCheck,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { toast } from 'sonner';

// ─── Types ───────────────────────────────────────────────────────

interface ProveedorInfo {
  nombre: string;
  contacto: string;
  telefono: string;
  empresa: string;
}

interface ProductoBase {
  id: string;
  nombre: string;
  stockActual: number;
  stockMinimo: number;
  precio: number;
  categoria: string | null;
  estado: 'AGOTADO' | 'POR_AGOTARSE' | 'NORMAL';
  proveedor: ProveedorInfo;
}

interface AlertaProducto extends ProductoBase {
  estado: 'AGOTADO' | 'POR_AGOTARSE';
}

interface Kpis {
  totalProductos: number;
  totalProveedores: number;
  alertasCriticas: number;
  productosSaludables: number;
}

interface TiendaInfo {
  nombre: string;
  propietario: string;
}

interface DashboardData {
  kpis: Kpis;
  alertas: AlertaProducto[];
  tienda: TiendaInfo;
}

interface ProductosResponse {
  productos: ProductoBase[];
  categorias: string[];
  statsPorCategoria: { categoria: string; total: number; enRiesgo: number }[];
  totalFiltrados: number;
}

// ─── Helpers ─────────────────────────────────────────────────────

function buildWhatsAppUrl(
  telefono: string,
  nombreContacto: string,
  nombreTienda: string,
  nombreProducto: string,
  stockActual: number,
  stockMinimo: number
): string {
  const condicion =
    stockActual === 0
      ? 'nos encontramos completamente SIN STOCK'
      : `nos encontramos con stock bajo (${stockActual} de ${stockMinimo} unidades mínimas)`;

  const mensaje =
    `Hola ${nombreContacto}, le saluda la Tienda de ${nombreTienda}. ` +
    `Necesito realizar un pedido urgente del producto: ${nombreProducto} ` +
    `debido a que ${condicion}. ` +
    `Quedo atento a su respuesta. Muchas gracias.`;

  const telefonoLimpio = telefono.replace(/[^0-9]/g, '');
  return `https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(mensaje)}`;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
  }).format(value);
}

function getStockPercentage(actual: number, minimo: number): number {
  if (actual === 0) return 0;
  return Math.round((actual / minimo) * 100);
}

const WHATSAPP_ICON = (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

// ─── KPI Card ────────────────────────────────────────────────────

function KpiCard({
  title,
  value,
  description,
  icon: Icon,
  color,
  delay,
}: {
  title: string;
  value: number | string;
  description: string;
  icon: React.ElementType;
  color: 'emerald' | 'amber' | 'rose' | 'sky';
  delay: number;
}) {
  const colorMap = {
    emerald: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
      border: 'border-emerald-200 dark:border-emerald-800',
      iconBg: 'bg-emerald-100 dark:bg-emerald-900/60',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      valueColor: 'text-emerald-700 dark:text-emerald-300',
    },
    amber: {
      bg: 'bg-amber-50 dark:bg-amber-950/40',
      border: 'border-amber-200 dark:border-amber-800',
      iconBg: 'bg-amber-100 dark:bg-amber-900/60',
      iconColor: 'text-amber-600 dark:text-amber-400',
      valueColor: 'text-amber-700 dark:text-amber-300',
    },
    rose: {
      bg: 'bg-rose-50 dark:bg-rose-950/40',
      border: 'border-rose-200 dark:border-rose-800',
      iconBg: 'bg-rose-100 dark:bg-rose-900/60',
      iconColor: 'text-rose-600 dark:text-rose-400',
      valueColor: 'text-rose-700 dark:text-rose-300',
    },
    sky: {
      bg: 'bg-sky-50 dark:bg-sky-950/40',
      border: 'border-sky-200 dark:border-sky-800',
      iconBg: 'bg-sky-100 dark:bg-sky-900/60',
      iconColor: 'text-sky-600 dark:text-sky-400',
      valueColor: 'text-sky-700 dark:text-sky-300',
    },
  };

  const c = colorMap[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
    >
      <Card className={`${c.bg} ${c.border} border-2 shadow-sm hover:shadow-md transition-shadow duration-300`}>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-semibold text-muted-foreground tracking-wide uppercase">
            {title}
          </CardTitle>
          <div className={`${c.iconBg} p-2.5 rounded-xl`}>
            <Icon className={`h-5 w-5 ${c.iconColor}`} />
          </div>
        </CardHeader>
        <CardContent>
          <motion.p
            className={`text-4xl font-bold ${c.valueColor} tabular-nums`}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: delay + 0.2, type: 'spring', stiffness: 150 }}
          >
            {value}
          </motion.p>
          <p className="text-xs text-muted-foreground mt-1.5">{description}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function KpiSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-10 rounded-xl" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-10 w-20 mb-2" />
        <Skeleton className="h-3 w-40" />
      </CardContent>
    </Card>
  );
}

// ─── Alerta Item (con edición rápida de stock) ───────────────────

function AlertaItem({
  alerta,
  nombreTienda,
  index,
  onStockUpdated,
}: {
  alerta: AlertaProducto;
  nombreTienda: string;
  index: number;
  onStockUpdated: () => void;
}) {
  const isAgotado = alerta.estado === 'AGOTADO';
  const stockPct = getStockPercentage(alerta.stockActual, alerta.stockMinimo);
  const [editando, setEditando] = useState(false);
  const [nuevoStock, setNuevoStock] = useState(String(alerta.stockActual));
  const [guardando, setGuardando] = useState(false);

  const whatsappUrl = buildWhatsAppUrl(
    alerta.proveedor.telefono,
    alerta.proveedor.contacto,
    nombreTienda,
    alerta.nombre,
    alerta.stockActual,
    alerta.stockMinimo
  );

  const handleGuardarStock = async () => {
    const val = parseInt(nuevoStock, 10);
    if (isNaN(val) || val < 0) return;
    setGuardando(true);
    try {
      const res = await fetch(`/api/productos/${alerta.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stockActual: val }),
      });
      if (res.ok) {
        toast.success(`Stock de "${alerta.nombre}" actualizado a ${val}`);
        setEditando(false);
        onStockUpdated();
      }
    } catch {
      toast.error('Error al actualizar el stock');
    } finally {
      setGuardando(false);
    }
  };

  const condicionMensaje =
    alerta.stockActual === 0
      ? `sin stock (${alerta.stockActual} unidades)`
      : `stock bajo (${alerta.stockActual} de ${alerta.stockMinimo} mín.)`;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: 'easeOut' }}
    >
      <Card
        className={`mb-3 border transition-all duration-200 hover:shadow-md ${
          isAgotado
            ? 'border-rose-300 bg-rose-50/50 dark:border-rose-800 dark:bg-rose-950/30'
            : 'border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/30'
        }`}
      >
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            {/* Info del producto */}
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div
                className={`mt-0.5 flex-shrink-0 rounded-full p-1 ${
                  isAgotado
                    ? 'bg-rose-100 dark:bg-rose-900/60'
                    : 'bg-amber-100 dark:bg-amber-900/60'
                }`}
              >
                {isAgotado ? (
                  <X className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-semibold text-sm truncate max-w-[260px]">
                    {alerta.nombre}
                  </h4>
                  <Badge
                    variant={isAgotado ? 'destructive' : 'secondary'}
                    className={`text-[10px] font-bold px-2 py-0.5 ${
                      !isAgotado
                        ? 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/60 dark:text-amber-300 dark:border-amber-700'
                        : ''
                    }`}
                  >
                    {isAgotado ? 'AGOTADO' : 'POR AGOTARSE'}
                  </Badge>
                  {alerta.categoria && (
                    <Badge variant="outline" className="text-[10px] px-2 py-0">
                      {alerta.categoria}
                    </Badge>
                  )}
                </div>

                {/* Barra de stock */}
                <div className="mt-2 space-y-1">
                  {editando ? (
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        value={nuevoStock}
                        onChange={(e) => setNuevoStock(e.target.value)}
                        className="h-8 w-24 text-sm"
                        autoFocus
                        onKeyDown={(e) => e.key === 'Enter' && handleGuardarStock()}
                      />
                      <Button
                        size="sm"
                        onClick={handleGuardarStock}
                        disabled={guardando}
                        className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        {guardando ? '...' : 'OK'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => { setEditando(false); setNuevoStock(String(alerta.stockActual)); }}
                        className="h-8"
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <button
                          onClick={() => setEditando(true)}
                          className="group flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                          title="Clic para editar stock"
                        >
                          <Pencil className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          <span>
                            Stock:{' '}
                            <span
                              className={`font-bold ${
                                isAgotado
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {alerta.stockActual}
                            </span>{' '}
                            / Mín: {alerta.stockMinimo}
                          </span>
                        </button>
                        <span>{formatCurrency(alerta.precio)}</span>
                      </div>
                      <Progress
                        value={Math.min(stockPct, 100)}
                        className={`h-2 cursor-pointer ${
                          isAgotado
                            ? '[&>div]:bg-rose-500'
                            : stockPct < 50
                              ? '[&>div]:bg-amber-500'
                              : '[&>div]:bg-yellow-500'
                        }`}
                        onClick={() => setEditando(true)}
                      />
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                  <Users className="h-3 w-3" />
                  <span className="font-medium">{alerta.proveedor.contacto}</span>
                  <span className="text-border">·</span>
                  <span className="truncate">{alerta.proveedor.empresa}</span>
                </div>
              </div>
            </div>

            {/* Botones de acción */}
            <div className="flex-shrink-0 flex items-center gap-2 sm:flex-col sm:items-end">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={() => window.open(whatsappUrl, '_blank', 'noopener,noreferrer')}
                      className="bg-[#25D366] hover:bg-[#1ebe57] text-white shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 gap-2 w-full sm:w-auto"
                      size="sm"
                    >
                      {WHATSAPP_ICON}
                      <span className="hidden sm:inline">Pedir por WhatsApp</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="left" className="max-w-xs">
                    <p className="text-xs">
                      Enviar pedido a <strong>{alerta.proveedor.contacto}</strong>{' '}
                      ({alerta.proveedor.telefono})
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <WhatsAppPreviewDialog
                alerta={alerta}
                nombreTienda={nombreTienda}
                whatsappUrl={whatsappUrl}
                condicionMensaje={condicionMensaje}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── WhatsApp Preview Dialog ─────────────────────────────────────

function WhatsAppPreviewDialog({
  alerta,
  nombreTienda,
  whatsappUrl,
  condicionMensaje,
}: {
  alerta: ProductoBase;
  nombreTienda: string;
  whatsappUrl: string;
  condicionMensaje: string;
}) {
  const condicionRaw =
    alerta.stockActual === 0
      ? `nos encontramos completamente SIN STOCK`
      : `nos encontramos con stock bajo (${alerta.stockActual} de ${alerta.stockMinimo} unidades mínimas)`;

  const mensajePreview =
    `Hola ${alerta.proveedor.contacto}, le saluda la Tienda de ${nombreTienda}. ` +
    `Necesito realizar un pedido urgente del producto: ${alerta.nombre} ` +
    `debido a que ${condicionRaw}. ` +
    `Quedo atento a su respuesta. Muchas gracias.`;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground gap-1 px-2">
          <MessageCircle className="h-3 w-3" />
          <span className="hidden sm:inline">Vista previa</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="bg-[#25D366] p-1.5 rounded-lg">{WHATSAPP_ICON}</div>
            Vista previa del mensaje
          </DialogTitle>
          <DialogDescription>
            Mensaje a <strong>{alerta.proveedor.contacto}</strong> ({alerta.proveedor.telefono})
          </DialogDescription>
        </DialogHeader>

        <div className="bg-[#e5ddd5] dark:bg-[#1a1a1a] rounded-xl p-4 space-y-2">
          <div className="flex justify-end">
            <div className="bg-[#dcf8c6] dark:bg-[#054640] rounded-xl rounded-tr-none px-4 py-3 max-w-[90%] shadow-sm">
              <p className="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-line leading-relaxed">
                {mensajePreview}
              </p>
              <div className="flex items-center justify-end gap-1 mt-1.5">
                <span className="text-[10px] text-gray-500 dark:text-gray-400">
                  {new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                </span>
                <svg className="h-3.5 w-3.5 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-muted/50 rounded-lg p-3 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Phone className="h-3 w-3" />
            <span><strong className="text-foreground">Destinatario:</strong> {alerta.proveedor.contacto} ({alerta.proveedor.telefono})</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Store className="h-3 w-3" />
            <span><strong className="text-foreground">Tienda:</strong> {nombreTienda}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShoppingCart className="h-3 w-3" />
            <span><strong className="text-foreground">Condición:</strong> {condicionMensaje}</span>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => navigator.clipboard.writeText(mensajePreview)}>
            Copiar mensaje
          </Button>
          <Button
            className="w-full sm:w-auto bg-[#25D366] hover:bg-[#1ebe57] text-white gap-2"
            onClick={() => window.open(whatsappUrl, '_blank', 'noopener,noreferrer')}
          >
            {WHATSAPP_ICON}
            Abrir WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Tabla de Productos (vista completa) ─────────────────────────

function ProductosTable({
  productos,
  nombreTienda,
  onStockUpdated,
}: {
  productos: ProductoBase[];
  nombreTienda: string;
  onStockUpdated: () => void;
}) {
  return (
    <ScrollArea className="max-h-[500px]">
      <div className="rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 sticky top-0 z-10">
            <tr>
              <th className="text-left p-3 font-semibold">Producto</th>
              <th className="text-left p-3 font-semibold hidden sm:table-cell">Categoría</th>
              <th className="text-center p-3 font-semibold">Stock</th>
              <th className="text-right p-3 font-semibold hidden md:table-cell">Precio</th>
              <th className="text-left p-3 font-semibold hidden lg:table-cell">Proveedor</th>
              <th className="text-center p-3 font-semibold">Estado</th>
              <th className="text-center p-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((p) => {
              const pct = getStockPercentage(p.stockActual, p.stockMinimo);
              const isAgotado = p.estado === 'AGOTADO';
              const isBajo = p.estado === 'POR_AGOTARSE';
              const whatsappUrl = buildWhatsAppUrl(
                p.proveedor.telefono, p.proveedor.contacto, nombreTienda,
                p.nombre, p.stockActual, p.stockMinimo
              );

              return (
                <ProductoRow
                  key={p.id}
                  producto={p}
                  pct={pct}
                  isAgotado={isAgotado}
                  isBajo={isBajo}
                  whatsappUrl={whatsappUrl}
                  nombreTienda={nombreTienda}
                  onStockUpdated={onStockUpdated}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </ScrollArea>
  );
}

function ProductoRow({
  producto: p,
  pct,
  isAgotado,
  isBajo,
  whatsappUrl,
  nombreTienda,
  onStockUpdated,
}: {
  producto: ProductoBase;
  pct: number;
  isAgotado: boolean;
  isBajo: boolean;
  whatsappUrl: string;
  nombreTienda: string;
  onStockUpdated: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [nuevoStock, setNuevoStock] = useState(String(p.stockActual));
  const [guardando, setGuardando] = useState(false);

  const handleGuardar = async () => {
    const val = parseInt(nuevoStock, 10);
    if (isNaN(val) || val < 0) return;
    setGuardando(true);
    try {
      const res = await fetch(`/api/productos/${p.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stockActual: val }),
      });
      if (res.ok) {
        toast.success(`Stock actualizado a ${val}`);
        setEditando(false);
        onStockUpdated();
      }
    } catch {
      toast.error('Error al guardar');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <tr className="border-t hover:bg-muted/30 transition-colors">
      <td className="p-3 font-medium max-w-[200px] truncate">{p.nombre}</td>
      <td className="p-3 hidden sm:table-cell">
        {p.categoria ? (
          <Badge variant="outline" className="text-[10px]">{p.categoria}</Badge>
        ) : '—'}
      </td>
      <td className="p-3 text-center">
        {editando ? (
          <div className="flex items-center justify-center gap-1">
            <Input
              type="number"
              min={0}
              value={nuevoStock}
              onChange={(e) => setNuevoStock(e.target.value)}
              className="h-7 w-16 text-xs text-center"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleGuardar()}
            />
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={handleGuardar} disabled={guardando}>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            </Button>
          </div>
        ) : (
          <button
            onClick={() => { setEditando(true); setNuevoStock(String(p.stockActual)); }}
            className="group inline-flex flex-col items-center gap-0.5 cursor-pointer"
            title="Clic para editar"
          >
            <span className={`font-bold tabular-nums ${isAgotado ? 'text-rose-600' : isBajo ? 'text-amber-600' : 'text-foreground'}`}>
              {p.stockActual}
            </span>
            <Progress value={Math.min(pct, 100)} className={`h-1.5 w-16 ${isAgotado ? '[&>div]:bg-rose-500' : isBajo ? '[&>div]:bg-amber-500' : '[&>div]:bg-emerald-500'}`} />
            <Pencil className="h-2.5 w-2.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        )}
      </td>
      <td className="p-3 text-right hidden md:table-cell tabular-nums">{formatCurrency(p.precio)}</td>
      <td className="p-3 hidden lg:table-cell">
        <div className="text-xs">
          <p className="font-medium">{p.proveedor.contacto}</p>
          <p className="text-muted-foreground truncate max-w-[140px]">{p.proveedor.empresa}</p>
        </div>
      </td>
      <td className="p-3 text-center">
        <Badge
          variant={isAgotado ? 'destructive' : isBajo ? 'secondary' : 'outline'}
          className={`text-[10px] font-bold ${!isAgotado && isBajo ? 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/60 dark:text-amber-300' : ''} ${!isAgotado && !isBajo ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' : ''}`}
        >
          {isAgotado ? 'AGOTADO' : isBajo ? 'BAJO' : 'OK'}
        </Badge>
      </td>
      <td className="p-3 text-center">
        {(isAgotado || isBajo) ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-[#25D366] hover:text-[#1ebe57] hover:bg-[#25D366]/10"
                  onClick={() => window.open(whatsappUrl, '_blank', 'noopener,noreferrer')}
                >
                  {WHATSAPP_ICON}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Pedir {p.nombre} por WhatsApp</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        )}
      </td>
    </tr>
  );
}

// ─── Gráfico de Salud por Categoría ──────────────────────────────

function CategoriaChart({ stats }: { stats: { categoria: string; total: number; enRiesgo: number }[] }) {
  const data = stats.map((s) => ({
    name: s.categoria.length > 12 ? s.categoria.slice(0, 12) + '…' : s.categoria,
    fullName: s.categoria,
    Saludables: s.total - s.enRiesgo,
    'En Riesgo': s.enRiesgo,
  }));

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
          Estado por Categoría
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <RechartsTooltip
                contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
                formatter={(value: number, name: string) => [value, name]}
                labelFormatter={(_label: string, payload: Array<{ payload: { fullName: string } }>) =>
                  payload?.[0]?.payload?.fullName ?? _label
                }
              />
              <Bar dataKey="Saludables" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
              <Bar dataKey="En Riesgo" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Gráfico Pie de Salud General ────────────────────────────────

function SaludGeneralPie({ kpis }: { kpis: Kpis }) {
  const data = [
    { name: 'Saludables', value: kpis.productosSaludables, fill: '#10b981' },
    { name: 'Por Agotarse', value: kpis.alertasCriticas - (kpis.totalProductos - kpis.productosSaludables - kpis.alertasCriticas < 0 ? 0 : kpis.totalProductos - kpis.productosSaludables - kpis.alertasCriticas), fill: '#f59e0b' },
    { name: 'Agotados', value: kpis.totalProductos - kpis.productosSaludables - (kpis.alertasCriticas > 0 ? Math.max(0, kpis.totalProductos - kpis.productosSaludables - kpis.alertasCriticas) : 0), fill: '#f43f5e' },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          Salud del Inventario
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <RechartsTooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Bulk WhatsApp Dialog ────────────────────────────────────────

function BulkWhatsAppDialog({
  alertas,
  nombreTienda,
}: {
  alertas: AlertaProducto[];
  nombreTienda: string;
}) {
  // Agrupar por proveedor para evitar duplicados
  const proveedoresUnicos = new Map<string, AlertaProducto[]>();
  for (const a of alertas) {
    const key = a.proveedor.telefono;
    if (!proveedoresUnicos.has(key)) proveedoresUnicos.set(key, []);
    proveedoresUnicos.get(key)!.push(a);
  }

  const handleEnviarTodos = () => {
    for (const [, productos] of proveedoresUnicos) {
      const p = productos[0];
      const url = buildWhatsAppUrl(
        p.proveedor.telefono, p.proveedor.contacto, nombreTienda,
        productos.map((pr) => pr.nombre).join(', '),
        productos.reduce((sum, pr) => sum + pr.stockActual, 0),
        productos[0].stockMinimo
      );
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    toast.success(`Se abrieron ${proveedoresUnicos.size} ventanas de WhatsApp`);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="bg-[#25D366] hover:bg-[#1ebe57] text-white gap-2 shadow-md hover:shadow-lg transition-all">
          {WHATSAPP_ICON}
          <Send className="h-4 w-4" />
          Pedir a todos
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="bg-[#25D366] p-1.5 rounded-lg">{WHATSAPP_ICON}</div>
            Envío Masivo por WhatsApp
          </DialogTitle>
          <DialogDescription>
            Se abrirá una ventana de WhatsApp por cada proveedor con productos críticos.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-60">
          <div className="space-y-2">
            {Array.from(proveedoresUnicos.entries()).map(([tel, productos]) => (
              <div key={tel} className="flex items-center gap-2 text-sm bg-muted/50 rounded-lg p-2.5">
                <div className="bg-rose-100 dark:bg-rose-900/60 p-1 rounded-full flex-shrink-0">
                  <AlertTriangle className="h-3 w-3 text-rose-600 dark:text-rose-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-xs">{productos[0].proveedor.contacto} <span className="text-muted-foreground">({tel})</span></p>
                  <p className="text-xs text-muted-foreground truncate">{productos.map((pr) => pr.nombre).join(', ')}</p>
                </div>
                <Badge variant="destructive" className="text-[10px] flex-shrink-0">{productos.length}</Badge>
              </div>
            ))}
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button
            onClick={handleEnviarTodos}
            className="w-full bg-[#25D366] hover:bg-[#1ebe57] text-white gap-2"
          >
            {WHATSAPP_ICON}
            Abrir {proveedoresUnicos.size} conversaciones
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Página Principal ────────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [productosData, setProductosData] = useState<ProductosResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingProductos, setLoadingProductos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [ultimaActualizacion, setUltimaActualizacion] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState('alertas');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Error al cargar');
      const json = await res.json();
      setData(json);
      setUltimaActualizacion(new Date());
    } catch {
      setError('No se pudieron cargar los datos. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchProductos = useCallback(async (q = '', cat = '', est = '') => {
    setLoadingProductos(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (cat && cat !== 'todas') params.set('categoria', cat);
      if (est && est !== 'todos') params.set('estado', est);
      const res = await fetch(`/api/productos?${params.toString()}`);
      if (!res.ok) throw new Error();
      const json = await res.json();
      setProductosData(json);
    } catch {
      toast.error('Error al cargar productos');
    } finally {
      setLoadingProductos(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    fetchProductos(busqueda, filtroCategoria, filtroEstado);
  }, [busqueda, filtroCategoria, filtroEstado, fetchProductos]);

  const handleStockUpdated = useCallback(() => {
    fetchDashboard();
    fetchProductos(busqueda, filtroCategoria, filtroEstado);
  }, [fetchDashboard, fetchProductos, busqueda, filtroCategoria, filtroEstado]);

  const agotados = data?.alertas.filter((a) => a.estado === 'AGOTADO') ?? [];
  const porAgotarse = data?.alertas.filter((a) => a.estado === 'POR_AGOTARSE') ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-white to-emerald-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950/20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-2 rounded-xl shadow-lg shadow-emerald-500/20">
                <Store className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight leading-tight">
                  {data?.tienda.nombre ?? 'Cargando...'}
                </h1>
                <p className="text-[10px] sm:text-xs text-muted-foreground hidden sm:block">
                  Panel de Control de Inventario
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {ultimaActualizacion && (
                <span className="text-[10px] text-muted-foreground hidden md:block tabular-nums">
                  Actualizado: {ultimaActualizacion.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
              <Button variant="ghost" size="icon" onClick={() => { fetchDashboard(); fetchProductos(busqueda, filtroCategoria, filtroEstado); }} disabled={loading} className="h-8 w-8">
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                <span className="sr-only">Actualizar</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {/* KPIs */}
        <section aria-label="Indicadores clave">
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <KpiSkeleton /><KpiSkeleton /><KpiSkeleton /><KpiSkeleton />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CircleAlert className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-semibold">Error al cargar</p>
              <p className="text-sm text-muted-foreground mb-4">{error}</p>
              <Button onClick={fetchDashboard} variant="outline" className="gap-2">
                <RefreshCw className="h-4 w-4" /> Reintentar
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <KpiCard
                  title="Total Productos" value={data!.kpis.totalProductos}
                  description="Productos únicos registrados" icon={Package} color="emerald" delay={0}
                />
                <KpiCard
                  title="Proveedores" value={data!.kpis.totalProveedores}
                  description="Distribuidores aliados" icon={Users} color="sky" delay={0.08}
                />
                <KpiCard
                  title="Alertas Críticas" value={data!.kpis.alertasCriticas}
                  description={data!.kpis.alertasCriticas > 0 ? 'Stock bajo o agotado' : 'Sin alertas'} icon={AlertTriangle}
                  color={data!.kpis.alertasCriticas > 0 ? 'rose' : 'emerald'} delay={0.16}
                />
                <KpiCard
                  title="Saludables" value={data!.kpis.productosSaludables}
                  description="Con stock suficiente" icon={CheckCircle2} color="emerald" delay={0.24}
                />
              </div>

              {/* Barra resumen + botón masivo */}
              {data!.kpis.alertasCriticas > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-rose-100 dark:bg-rose-900/60 p-2 rounded-lg flex-shrink-0">
                      <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    </div>
                    <p className="text-sm text-rose-700 dark:text-rose-300">
                      <strong>{agotados.length} agotado{agotados.length !== 1 ? 's' : ''}</strong> y{' '}
                      <strong>{porAgotarse.length} por agotarse</strong>.
                      Haz clic en el stock para editar, o usa el botón para pedir a todos.
                    </p>
                  </div>
                  <BulkWhatsAppDialog alertas={data!.alertas} nombreTienda={data!.tienda.nombre} />
                </motion.div>
              )}
            </>
          )}
        </section>

        {/* Tabs */}
        <section className="mt-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="alertas" className="gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Alertas
                {data && data.kpis.alertasCriticas > 0 && (
                  <Badge variant="destructive" className="ml-1 text-[10px] px-1.5 py-0">{data.kpis.alertasCriticas}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="productos" className="gap-1.5">
                <LayoutGrid className="h-3.5 w-3.5" />
                Todos los Productos
              </TabsTrigger>
              <TabsTrigger value="analisis" className="gap-1.5">
                <BarChart3 className="h-3.5 w-3.5" />
                Análisis
              </TabsTrigger>
            </TabsList>

            {/* Tab: Alertas */}
            <TabsContent value="alertas">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
                  Alertas Críticas
                  {data && (
                    <Badge variant="destructive" className="tabular-nums">{data.alertas.length}</Badge>
                  )}
                </h2>
                {data && data.alertas.length > 0 && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Agotados ({agotados.length})</span>
                    <Separator orientation="vertical" className="h-3" />
                    <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Bajo ({porAgotarse.length})</span>
                  </div>
                )}
              </div>

              {loading ? (
                <div className="space-y-3">{[1, 2, 3].map((i) => (
                  <Card key={i}><CardContent className="p-4"><div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="flex-1 space-y-2"><Skeleton className="h-4 w-64" /><Skeleton className="h-2 w-full" /></div>
                    <Skeleton className="h-9 w-40" />
                  </div></CardContent></Card>
                ))}</div>
              ) : data && data.alertas.length > 0 ? (
                <ScrollArea className="max-h-[600px]">
                  <div className="pr-4">
                    <AnimatePresence>
                      {data.alertas.map((alerta, idx) => (
                        <AlertaItem
                          key={alerta.id}
                          alerta={alerta}
                          nombreTienda={data.tienda.nombre}
                          index={idx}
                          onStockUpdated={handleStockUpdated}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </ScrollArea>
              ) : (
                !error && (
                  <div className="text-center py-16">
                    <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-full p-4 w-fit mx-auto mb-4">
                      <Package className="h-8 w-8 text-emerald-500" />
                    </div>
                    <h3 className="text-lg font-semibold mb-1">Todo en orden</h3>
                    <p className="text-sm text-muted-foreground">Todos los productos tienen stock suficiente.</p>
                  </div>
                )
              )}
            </TabsContent>

            {/* Tab: Todos los Productos */}
            <TabsContent value="productos">
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar producto, proveedor o categoría..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="flex gap-2">
                  <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
                    <SelectTrigger className="w-[150px]"><Filter className="h-3.5 w-3.5 mr-1.5" /><SelectValue placeholder="Categoría" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas</SelectItem>
                      {productosData?.categorias.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filtroEstado} onValueChange={setFiltroEstado}>
                    <SelectTrigger className="w-[140px]"><SelectValue placeholder="Estado" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      <SelectItem value="normal">Saludable</SelectItem>
                      <SelectItem value="bajo">Bajo</SelectItem>
                      <SelectItem value="agotado">Agotado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {loadingProductos ? (
                <div className="space-y-2">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}</div>
              ) : productosData && productosData.productos.length > 0 ? (
                <>
                  <p className="text-xs text-muted-foreground mb-2 tabular-nums">
                    {productosData.totalFiltrados} producto{productosData.totalFiltrados !== 1 ? 's' : ''} encontrado{productosData.totalFiltrados !== 1 ? 's' : ''}
                  </p>
                  <ProductosTable
                    productos={productosData.productos}
                    nombreTienda={data?.tienda.nombre ?? 'Mi Tienda'}
                    onStockUpdated={handleStockUpdated}
                  />
                </>
              ) : (
                <div className="text-center py-12">
                  <Search className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No se encontraron productos con esos filtros.</p>
                </div>
              )}
            </TabsContent>

            {/* Tab: Análisis */}
            <TabsContent value="analisis">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {productosData?.statsPorCategoria && productosData.statsPorCategoria.length > 0 && (
                  <CategoriaChart stats={productosData.statsPorCategoria} />
                )}
                {data && (
                  <SaludGeneralPie kpis={data.kpis} />
                )}
              </div>

              {/* Resumen de proveedores con más alertas */}
              {data && data.alertas.length > 0 && (
                <Card className="mt-4">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      Proveedores con Alertas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {Array.from(
                        new Map(
                          data.alertas.map((a) => [
                            a.proveedor.telefono,
                            { proveedor: a.proveedor, alertas: data.alertas.filter((al) => al.proveedor.telefono === a.proveedor.telefono) },
                          ])
                        ).values()
                      )
                        .sort((a, b) => b.alertas.length - a.alertas.length)
                        .map(({ proveedor, alertas: alerts }) => (
                          <div key={proveedor.telefono} className="flex items-center justify-between bg-muted/50 rounded-lg p-3">
                            <div>
                              <p className="font-medium text-sm">{proveedor.contacto}</p>
                              <p className="text-xs text-muted-foreground">{proveedor.empresa}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <p className="text-xs text-muted-foreground">Productos</p>
                                <p className="font-bold text-rose-600 tabular-nums">{alerts.length}</p>
                              </div>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="text-[#25D366] hover:text-[#1ebe57] hover:bg-[#25D366]/10"
                                      onClick={() => {
                                        for (const a of alerts) {
                                          const url = buildWhatsAppUrl(a.proveedor.telefono, a.proveedor.contacto, data!.tienda.nombre, a.nombre, a.stockActual, a.stockMinimo);
                                          window.open(url, '_blank', 'noopener,noreferrer');
                                        }
                                        toast.success(`Enviando ${alerts.length} pedidos a ${proveedor.contacto}`);
                                      }}
                                    >
                                      {WHATSAPP_ICON}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Pedir {alerts.length} productos a {proveedor.contacto}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Store className="h-3.5 w-3.5" />
              <span>{data?.tienda.nombre ?? 'Inventario'} — Sistema de Gestión</span>
            </div>
            <span className="tabular-nums">
              {ultimaActualizacion
                ? `Última actualización: ${ultimaActualizacion.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                : '—'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}