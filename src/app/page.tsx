'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  Users,
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  Phone,
  MessageCircle,
  Store,
  TrendingDown,
  ShoppingCart,
  Loader2,
  RefreshCw,
  ChevronRight,
  CircleAlert,
  X,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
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

// ─── Types ───────────────────────────────────────────────────────

interface ProveedorInfo {
  nombre: string;
  contacto: string;
  telefono: string;
  empresa: string;
}

interface AlertaProducto {
  id: string;
  nombre: string;
  stockActual: number;
  stockMinimo: number;
  precio: number;
  categoria: string | null;
  estado: 'AGOTADO' | 'POR_AGOTARSE';
  proveedor: ProveedorInfo;
}

interface Kpis {
  totalProductos: number;
  totalProveedores: number;
  alertasCriticas: number;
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

// ─── Helpers ─────────────────────────────────────────────────────

/**
 * Construye la URL de WhatsApp con el mensaje pre-llenado.
 * Codifica correctamente todos los caracteres especiales.
 */
function buildWhatsAppUrl(
  telefono: string,
  nombreContacto: string,
  nombreTienda: string,
  nombreProducto: string,
  stockActual: number
): string {
  const mensaje =
    `Hola ${nombreContacto}, le saluda la Tienda de ${nombreTienda}. ` +
    `Necesito realizar un pedido urgente del producto: ${nombreProducto} ` +
    `debido a que nos encontramos con stock bajo (${stockActual} unidades disponibles). ` +
    `Quedo atento a su respuesta. Muchas gracias.`;

  const base = '51987654321'; // teléfono por defecto si no hay
  const telefonoLimpio = telefono.replace(/[^0-9]/g, '') || base;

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
  // Mostramos el porcentaje relativo al mínimo (100% = en el mínimo, <100% = debajo)
  return Math.round((actual / minimo) * 100);
}

// ─── Componentes ─────────────────────────────────────────────────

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
  color: 'emerald' | 'amber' | 'rose';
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

function AlertaItem({
  alerta,
  nombreTienda,
  index,
}: {
  alerta: AlertaProducto;
  nombreTienda: string;
  index: number;
}) {
  const isAgotado = alerta.estado === 'AGOTADO';
  const stockPct = getStockPercentage(alerta.stockActual, alerta.stockMinimo);

  const whatsappUrl = buildWhatsAppUrl(
    alerta.proveedor.telefono,
    alerta.proveedor.contacto,
    nombreTienda,
    alerta.nombre,
    alerta.stockActual
  );

  const handleWhatsAppClick = () => {
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06, ease: 'easeOut' }}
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
            {/* Indicador de estado + Info del producto */}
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
                  <h4 className="font-semibold text-sm truncate max-w-[280px]">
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
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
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
                    <span>{formatCurrency(alerta.precio)}</span>
                  </div>
                  <Progress
                    value={Math.min(stockPct, 100)}
                    className={`h-2 ${
                      isAgotado
                        ? '[&>div]:bg-rose-500'
                        : stockPct < 50
                          ? '[&>div]:bg-amber-500'
                          : '[&>div]:bg-yellow-500'
                    }`}
                  />
                </div>

                {/* Info del proveedor */}
                <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                  <Users className="h-3 w-3" />
                  <span className="font-medium">{alerta.proveedor.contacto}</span>
                  <span className="text-border">·</span>
                  <span className="truncate">{alerta.proveedor.empresa}</span>
                </div>
              </div>
            </div>

            {/* Botón WhatsApp */}
            <div className="flex-shrink-0 flex items-center gap-2 sm:flex-col sm:items-end">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={handleWhatsAppClick}
                      className="bg-[#25D366] hover:bg-[#1ebe57] text-white shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 gap-2 w-full sm:w-auto"
                      size="sm"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-4 w-4 fill-current"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                      </svg>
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

              {/* Diálogo de vista previa del mensaje */}
              <WhatsAppPreviewDialog
                alerta={alerta}
                nombreTienda={nombreTienda}
                whatsappUrl={whatsappUrl}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function WhatsAppPreviewDialog({
  alerta,
  nombreTienda,
  whatsappUrl,
}: {
  alerta: AlertaProducto;
  nombreTienda: string;
  whatsappUrl: string;
}) {
  const mensajePreview =
    `Hola ${alerta.proveedor.contacto}, le saluda la Tienda de ${nombreTienda}. ` +
    `Necesito realizar un pedido urgente del producto: ${alerta.nombre} ` +
    `debido a que nos encontramos con stock bajo (${alerta.stockActual} unidades disponibles). ` +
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
            <div className="bg-[#25D366] p-1.5 rounded-lg">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-white"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
            </div>
            Vista previa del mensaje
          </DialogTitle>
          <DialogDescription>
            Mensaje que se enviará a <strong>{alerta.proveedor.contacto}</strong> ({alerta.proveedor.telefono})
          </DialogDescription>
        </DialogHeader>

        {/* Simulación de burbuja de chat WhatsApp */}
        <div className="bg-[#e5ddd5] dark:bg-[#1a1a1a] rounded-xl p-4 space-y-2">
          <div className="flex justify-end">
            <div className="bg-[#dcf8c6] dark:bg-[#054640] rounded-xl rounded-tr-none px-4 py-3 max-w-[90%] shadow-sm">
              <p className="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-line leading-relaxed">
                {mensajePreview}
              </p>
              <div className="flex items-center justify-end gap-1 mt-1.5">
                <span className="text-[10px] text-gray-500 dark:text-gray-400">
                  {new Date().toLocaleTimeString('es-PE', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <svg
                  className="h-3.5 w-3.5 text-blue-500"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Info del envío */}
        <div className="bg-muted/50 rounded-lg p-3 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Phone className="h-3 w-3" />
            <span>
              <strong className="text-foreground">Destinatario:</strong>{' '}
              {alerta.proveedor.contacto} ({alerta.proveedor.telefono})
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Store className="h-3 w-3" />
            <span>
              <strong className="text-foreground">Tienda:</strong> {nombreTienda}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShoppingCart className="h-3 w-3" />
            <span>
              <strong className="text-foreground">Producto:</strong> {alerta.nombre}
            </span>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => navigator.clipboard.writeText(mensajePreview)}
          >
            Copiar mensaje
          </Button>
          <Button
            className="w-full sm:w-auto bg-[#25D366] hover:bg-[#1ebe57] text-white gap-2"
            onClick={() => window.open(whatsappUrl, '_blank', 'noopener,noreferrer')}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-current"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            Abrir WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Página Principal ────────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Error al cargar los datos');
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError('No se pudieron cargar los datos del dashboard. Intente nuevamente.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const agotados = data?.alertas.filter((a) => a.estado === 'AGOTADO') ?? [];
  const porAgotarse = data?.alertas.filter((a) => a.estado === 'POR_AGOTARSE') ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-white to-emerald-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950/20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-2 rounded-xl shadow-lg shadow-emerald-500/20">
                <Store className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">
                  {data?.tienda.nombre ?? 'Cargando...'}
                </h1>
                <p className="text-xs text-muted-foreground hidden sm:block">
                  Panel de Control de Inventario
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={fetchDashboard}
                disabled={loading}
                className="h-9 w-9"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                <span className="sr-only">Actualizar</span>
              </Button>
              <Badge variant="outline" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                En línea
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* KPIs */}
        <section aria-label="Indicadores clave de rendimiento">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiSkeleton />
              <KpiSkeleton />
              <KpiSkeleton />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CircleAlert className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-semibold">Error al cargar</p>
              <p className="text-sm text-muted-foreground mb-4">{error}</p>
              <Button onClick={fetchDashboard} variant="outline" className="gap-2">
                <RefreshCw className="h-4 w-4" />
                Reintentar
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <KpiCard
                  title="Total Productos"
                  value={data!.kpis.totalProductos}
                  description="Productos únicos registrados en la tienda"
                  icon={Package}
                  color="emerald"
                  delay={0}
                />
                <KpiCard
                  title="Proveedores Aliados"
                  value={data!.kpis.totalProveedores}
                  description="Distribuidores activos asociados"
                  icon={Users}
                  color="emerald"
                  delay={0.1}
                />
                <KpiCard
                  title="Alertas Críticas"
                  value={data!.kpis.alertasCriticas}
                  description="Productos con stock bajo o agotado"
                  icon={AlertTriangle}
                  color={data!.kpis.alertasCriticas > 0 ? 'rose' : 'amber'}
                  delay={0.2}
                />
              </div>

              {/* Resumen rápido debajo de KPIs */}
              {data!.kpis.alertasCriticas > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="mt-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl p-3 flex items-center gap-3"
                >
                  <div className="bg-rose-100 dark:bg-rose-900/60 p-2 rounded-lg flex-shrink-0">
                    <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  </div>
                  <p className="text-sm text-rose-700 dark:text-rose-300">
                    <strong>{agotados.length} producto{agotados.length !== 1 ? 's' : ''} agotado{agotados.length !== 1 ? 's' : ''}</strong> y{' '}
                    <strong>{porAgotarse.length} por agotarse</strong>. 
                    Usa el botón de WhatsApp para hacer pedidos directamente a tus proveedores.
                  </p>
                </motion.div>
              )}
            </>
          )}
        </section>

        {/* Sección de Alertas Críticas */}
        <section aria-label="Alertas críticas de inventario" className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <h2 className="text-xl font-bold tracking-tight">Alertas Críticas</h2>
              {data && (
                <Badge variant="destructive" className="ml-1 tabular-nums">
                  {data.alertas.length}
                </Badge>
              )}
            </div>
            {data && data.alertas.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <span>Agotados ({agotados.length})</span>
                </div>
                <Separator orientation="vertical" className="h-3" />
                <div className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  <span>Por agotarse ({porAgotarse.length})</span>
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-8 w-8 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-64" />
                        <Skeleton className="h-3 w-48" />
                        <Skeleton className="h-2 w-full" />
                      </div>
                      <Skeleton className="h-9 w-40" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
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
                    />
                  ))}
                </AnimatePresence>
              </div>
            </ScrollArea>
          ) : (
            !error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16"
              >
                <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-full p-4 w-fit mx-auto mb-4">
                  <Package className="h-8 w-8 text-emerald-500" />
                </div>
                <h3 className="text-lg font-semibold mb-1">Todo en orden</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  No hay alertas críticas en este momento. Todos los productos tienen stock suficiente.
                </p>
              </motion.div>
            )
          )}
        </section>

        {/* Nota informativa */}
        {data && data.alertas.length > 0 && (
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-8 mb-4"
            aria-label="Información sobre la integración WhatsApp"
          >
            <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border-emerald-200 dark:border-emerald-800">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="bg-[#25D366] p-2 rounded-xl flex-shrink-0">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5 fill-white"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-emerald-800 dark:text-emerald-200 mb-1">
                      Pedidos Automatizados con WhatsApp
                    </h4>
                    <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80 leading-relaxed">
                      Haz clic en el botón verde junto a cada producto para enviar automáticamente un 
                      mensaje de pedido al proveedor. El mensaje incluye el nombre del producto, 
                      el stock actual y un saludo personalizado. También puedes previsualizar el 
                      mensaje antes de enviarlo.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Store className="h-3.5 w-3.5" />
              <span>
                {data?.tienda.nombre ?? 'Inventario'} — Sistema de Gestión de Inventario
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span>Actualizado: {new Date().toLocaleDateString('es-PE', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}