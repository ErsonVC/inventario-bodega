'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package, Users, AlertTriangle, Phone, MessageCircle, Store,
  TrendingDown, ShoppingCart, RefreshCw, CircleAlert, X, Search,
  Filter, CheckCircle2, Pencil, Send, LayoutGrid, BarChart3,
  ClipboardCheck, Plus, Trash2, UserPlus, DollarSign, Tag,
  AlertCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts';
import { toast } from 'sonner';

// ─── Types ───────────────────────────────────────────────────────

interface ProveedorInfo {
  id?: string; nombre: string; contacto: string; telefono: string; empresa: string;
}

interface ProductoBase {
  id: string; nombre: string; codigoBarras?: string | null;
  stockActual: number; stockMinimo: number;
  precioCompra: number; precioVenta: number;
  categoria: string | null;
  estado: 'AGOTADO' | 'POR_AGOTARSE' | 'NORMAL';
  proveedor: ProveedorInfo;
}

interface AlertaProducto extends ProductoBase {
  estado: 'AGOTADO' | 'POR_AGOTARSE';
  precio: number;
}

interface Kpis {
  totalProductos: number; totalProveedores: number;
  alertasCriticas: number; productosSaludables: number;
}

interface DashboardData {
  kpis: Kpis; alertas: AlertaProducto[];
  tienda: { nombre: string; propietario: string };
}

interface ProductosResponse {
  productos: ProductoBase[]; categorias: string[];
  statsPorCategoria: { categoria: string; total: number; enRiesgo: number }[];
  totalFiltrados: number;
}

interface ProveedorConConteo {
  id: string; nombre: string; contacto: string; telefono: string;
  empresa: string; createdAt: string; updatedAt: string;
  _count: { productos: number };
}

// ─── Helpers ─────────────────────────────────────────────────────

function buildWhatsAppUrl(telefono: string, contacto: string, tienda: string, producto: string, stockActual: number, stockMinimo: number) {
  const condicion = stockActual === 0
    ? 'nos encontramos completamente SIN STOCK'
    : `nos encontramos con stock bajo (${stockActual} de ${stockMinimo} unidades mínimas)`;
  const msg = `Hola ${contacto}, le saluda la Tienda de ${tienda}. Necesito realizar un pedido urgente del producto: ${producto} debido a que ${condicion}. Quedo atento a su respuesta. Muchas gracias.`;
  return `https://wa.me/${telefono.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(msg)}`;
}

function fmt(v: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 }).format(v);
}

function stockPct(actual: number, minimo: number) { return actual === 0 ? 0 : Math.round((actual / minimo) * 100); }

const WA_ICON = <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>;

const ESTADO_BADGE = {
  AGOTADO: { label: 'AGOTADO', variant: 'destructive' as const, cls: '' },
  POR_AGOTARSE: { label: 'CRÍTICO', variant: 'secondary' as const, cls: 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/60 dark:text-amber-300 dark:border-amber-700' },
  NORMAL: { label: 'ÓPTIMO', variant: 'outline' as const, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
};

// ─── Reusable: Inline Stock Editor ───────────────────────────────

function StockEditor({ value, minimo, onSave }: { value: number; minimo: number; onSave: (v: number) => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(String(value));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const n = parseInt(val, 10);
    if (isNaN(n) || n < 0) return;
    setSaving(true);
    await onSave(n);
    setSaving(false);
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      save();
    } else if (e.key === 'Escape') {
      setEditing(false);
      setVal(String(value));
    }
  };

  if (editing) {
    return <div className="flex items-center gap-1">
      <Input
        type="number"
        min={0}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        className="h-8 w-20 text-xs text-center"
        autoFocus
        onKeyDown={handleKeyDown}
      />
      <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={save} disabled={saving}><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /></Button>
      <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => { setEditing(false); setVal(String(value)); }}><X className="h-3.5 w-3.5" /></Button>
    </div>;
  }

  return <button onClick={() => { setVal(String(value)); setEditing(true); }} className="group cursor-pointer inline-flex flex-col items-center gap-0.5">
    <span className="font-bold tabular-nums text-sm">{value}</span>
    <Progress value={minimo > 0 ? Math.min(stockPct(value, minimo), 100) : (value > 0 ? 100 : 0)} className="h-1.5 w-16" />
    <Pencil className="h-2.5 w-2.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
  </button>;
}

// ─── KPI Card ────────────────────────────────────────────────────

function KpiCard({ title, value, description, icon: Icon, color, delay }: {
  title: string; value: number | string; description: string; icon: React.ElementType;
  color: 'emerald' | 'amber' | 'rose' | 'sky'; delay: number;
}) {
  const m = { emerald: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', border: 'border-emerald-200 dark:border-emerald-800', iBg: 'bg-emerald-100 dark:bg-emerald-900/60', iC: 'text-emerald-600 dark:text-emerald-400', vC: 'text-emerald-700 dark:text-emerald-300' }, amber: { bg: 'bg-amber-50 dark:bg-amber-950/40', border: 'border-amber-200 dark:border-amber-800', iBg: 'bg-amber-100 dark:bg-amber-900/60', iC: 'text-amber-600 dark:text-amber-400', vC: 'text-amber-700 dark:text-amber-300' }, rose: { bg: 'bg-rose-50 dark:bg-rose-950/40', border: 'border-rose-200 dark:border-rose-800', iBg: 'bg-rose-100 dark:bg-rose-900/60', iC: 'text-rose-600 dark:text-rose-400', vC: 'text-rose-700 dark:text-rose-300' }, sky: { bg: 'bg-sky-50 dark:bg-sky-950/40', border: 'border-sky-200 dark:border-sky-800', iBg: 'bg-sky-100 dark:bg-sky-900/60', iC: 'text-sky-600 dark:text-sky-400', vC: 'text-sky-700 dark:text-sky-300' } };
  const c = m[color];
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay, ease: 'easeOut' }}>
      <Card className={`${c.bg} ${c.border} border-2 shadow-sm hover:shadow-md transition-shadow`}>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xs sm:text-sm font-semibold text-muted-foreground tracking-wide uppercase">{title}</CardTitle>
          <div className={`${c.iBg} p-2 sm:p-2.5 rounded-xl`}><Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${c.iC}`} /></div>
        </CardHeader>
        <CardContent>
          <motion.p className={`text-3xl sm:text-4xl font-bold ${c.vC} tabular-nums`} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, delay: delay + 0.2, type: 'spring', stiffness: 150 }}>{value}</motion.p>
          <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">{description}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ─── WhatsApp Preview Dialog ─────────────────────────────────────

function WhatsAppPreview({ alerta, nombreTienda }: { alerta: ProductoBase; nombreTienda: string }) {
  const condRaw = alerta.stockActual === 0 ? 'nos encontramos completamente SIN STOCK' : `nos encontramos con stock bajo (${alerta.stockActual} de ${alerta.stockMinimo} unidades mínimas)`;
  const msg = `Hola ${alerta.proveedor.contacto}, le saluda la Tienda de ${nombreTienda}. Necesito realizar un pedido urgente del producto: ${alerta.nombre} debido a que ${condRaw}. Quedo atento a su respuesta. Muchas gracias.`;
  const url = buildWhatsAppUrl(alerta.proveedor.telefono, alerta.proveedor.contacto, nombreTienda, alerta.nombre, alerta.stockActual, alerta.stockMinimo);
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground gap-1 px-2"><MessageCircle className="h-3 w-3" /><span className="hidden sm:inline">Vista previa</span></Button></DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><div className="bg-[#25D366] p-1.5 rounded-lg">{WA_ICON}</div>Vista previa del mensaje</DialogTitle>
          <DialogDescription>Mensaje a <strong>{alerta.proveedor.contacto}</strong> ({alerta.proveedor.telefono})</DialogDescription>
        </DialogHeader>
        <div className="bg-[#e5ddd5] dark:bg-[#1a1a1a] rounded-xl p-4"><div className="flex justify-end"><div className="bg-[#dcf8c6] dark:bg-[#054640] rounded-xl rounded-tr-none px-4 py-3 max-w-[90%] shadow-sm"><p className="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-line leading-relaxed">{msg}</p><div className="flex items-center justify-end gap-1 mt-1.5"><span className="text-[10px] text-gray-500 dark:text-gray-400">{new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}</span><svg className="h-3.5 w-3.5 text-blue-500" viewBox="0 0 24 24" fill="currentColor"><path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z" /></svg></div></div></div></div>
        <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-2"><Phone className="h-3 w-3" /><span><strong className="text-foreground">Para:</strong> {alerta.proveedor.contacto} ({alerta.proveedor.telefono})</span></div>
          <div className="flex items-center gap-2"><Store className="h-3 w-3" /><span><strong className="text-foreground">Tienda:</strong> {nombreTienda}</span></div>
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => navigator.clipboard.writeText(msg)}>Copiar mensaje</Button>
          <Button className="w-full sm:w-auto bg-[#25D366] hover:bg-[#1ebe57] text-white gap-2" onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}>{WA_ICON} Abrir WhatsApp</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Formulario Producto ─────────────────────────────────────────

// Componente helper para campos de formulario (movido fuera para evitar re-renders)
interface FormFieldProps {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  prefix?: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  inputClassName?: string;
}

function FormField({ label, name, type = 'text', placeholder, prefix, value, onChange, inputClassName }: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium" htmlFor={`field-${name}`}>{label}</Label>
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10">{prefix}</span>}
        <Input
          id={`field-${name}`}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClassName} ${prefix ? 'pl-8' : ''}`}
        />
      </div>
    </div>
  );
}

function ProductoFormDialog({ proveedores, onSaved, editData }: {
  proveedores: ProveedorConConteo[];
  onSaved: () => void;
  editData?: ProductoBase;
}) {
  const [open, setOpen] = useState(!!editData);
  const [form, setForm] = useState({
    nombre: editData?.nombre ?? '', codigoBarras: editData?.codigoBarras ?? '',
    stockActual: String(editData?.stockActual ?? 0), stockMinimo: String(editData?.stockMinimo ?? 5),
    precioCompra: String(editData?.precioCompra ?? 0), precioVenta: String(editData?.precioVenta ?? 0),
    categoria: editData?.categoria ?? '', proveedorId: editData?.proveedor.id ?? '',
  });
  const [saving, setSaving] = useState(false);

  const set = useCallback((k: string, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
  }, []);

  const submit = async () => {
    if (!form.nombre.trim() || !form.proveedorId) { toast.error('Nombre y Proveedor son obligatorios'); return; }
    setSaving(true);
    try {
      const body = { nombre: form.nombre, codigoBarras: form.codigoBarras || null, stockActual: Number(form.stockActual), stockMinimo: Number(form.stockMinimo), precioCompra: Number(form.precioCompra), precioVenta: Number(form.precioVenta), categoria: form.categoria || null, proveedorId: form.proveedorId };
      const url = editData ? `/api/productos/${editData.id}` : '/api/productos';
      const res = await fetch(url, { method: editData ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Error'); }
      toast.success(editData ? 'Producto actualizado' : 'Producto creado');
      onSaved();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Error'); }
    finally { setSaving(false); }
  };

  const inputCls = 'h-10 text-sm';

  const content = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
      <div className="sm:col-span-2">
        <FormField
          label="Nombre del producto *"
          name="nombre"
          placeholder="Ej: Arroz Extra 5kg"
          value={form.nombre}
          onChange={(v) => set('nombre', v)}
          inputClassName={inputCls}
        />
      </div>
      <FormField
        label="Código de barras / ID"
        name="codigoBarras"
        placeholder="Ej: ARB-001 (opcional)"
        prefix={<Tag className="h-3.5 w-3.5" />}
        value={form.codigoBarras}
        onChange={(v) => set('codigoBarras', v)}
        inputClassName={inputCls}
      />
      <div className="space-y-1.5">
        <Label className="text-xs font-medium" htmlFor="proveedor-select">Proveedor *</Label>
        <Select value={form.proveedorId} onValueChange={(v) => set('proveedorId', v)}>
          <SelectTrigger id="proveedor-select" className={inputCls}><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
          <SelectContent>{proveedores.map((p) => <SelectItem key={p.id} value={p.id}>{p.empresa}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium" htmlFor="categoria-input">Categoría</Label>
        <Input
          id="categoria-input"
          placeholder="Ej: Abarrotes"
          value={form.categoria}
          onChange={(e) => set('categoria', e.target.value)}
          className={inputCls}
        />
      </div>
      <FormField
        label="Precio de Compra *"
        name="precioCompra"
        type="number"
        placeholder="0.00"
        prefix={<DollarSign className="h-3.5 w-3.5" />}
        value={form.precioCompra}
        onChange={(v) => set('precioCompra', v)}
        inputClassName={inputCls}
      />
      <FormField
        label="Precio de Venta *"
        name="precioVenta"
        type="number"
        placeholder="0.00"
        prefix={<DollarSign className="h-3.5 w-3.5" />}
        value={form.precioVenta}
        onChange={(v) => set('precioVenta', v)}
        inputClassName={inputCls}
      />
      <FormField
        label="Stock Actual *"
        name="stockActual"
        type="number"
        placeholder="0"
        prefix={<Package className="h-3.5 w-3.5" />}
        value={form.stockActual}
        onChange={(v) => set('stockActual', v)}
        inputClassName={inputCls}
      />
      <FormField
        label="Stock Mínimo *"
        name="stockMinimo"
        type="number"
        placeholder="5"
        prefix={<AlertTriangle className="h-3.5 w-3.5" />}
        value={form.stockMinimo}
        onChange={(v) => set('stockMinimo', v)}
        inputClassName={inputCls}
      />
    </div>
  );

  const close = () => { setOpen(false); onSaved(); };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) close(); else setOpen(true); }}>
      {!editData && <DialogTrigger asChild><Button className="gap-1.5"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Agregar Producto</span></Button></DialogTrigger>}
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editData ? 'Editar Producto' : 'Nuevo Producto'}</DialogTitle><DialogDescription>{editData ? 'Modifica los datos del producto' : 'Registra un producto en el inventario'}</DialogDescription></DialogHeader>
        {content}
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={close} className="w-full sm:w-auto">Cancelar</Button>
          <Button onClick={submit} disabled={saving} className="gap-1 w-full sm:w-auto">{editData ? <CheckCircle2 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{saving ? '...' : editData ? 'Guardar' : 'Crear'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Formulario Proveedor ────────────────────────────────────────

function ProveedorFormDialog({ onSaved, editData }: { onSaved: () => void; editData?: ProveedorConConteo }) {
  const [open, setOpen] = useState(!!editData);
  const [form, setForm] = useState({ empresa: editData?.empresa ?? '', contacto: editData?.contacto ?? '', telefono: editData?.telefono ?? '', nombre: editData?.nombre ?? '' });
  const [saving, setSaving] = useState(false);

  const set = useCallback((k: string, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
  }, []);

  const submit = async () => {
    if (!form.empresa.trim() || !form.contacto.trim() || !form.telefono.trim()) { toast.error('Empresa, Contacto y Teléfono son obligatorios'); return; }
    setSaving(true);
    try {
      const url = editData ? `/api/proveedores/${editData.id}` : '/api/proveedores';
      const res = await fetch(url, { method: editData ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Error'); }
      toast.success(editData ? 'Proveedor actualizado' : 'Proveedor registrado');
      onSaved();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Error'); }
    finally { setSaving(false); }
  };

  const close = () => { setOpen(false); onSaved(); };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) close(); else setOpen(true); }}>
      {!editData && <DialogTrigger asChild><Button className="gap-1.5"><UserPlus className="h-4 w-4" /><span className="hidden sm:inline">Agregar Proveedor</span></Button></DialogTrigger>}
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editData ? 'Editar Proveedor' : 'Nuevo Proveedor'}</DialogTitle>{!editData && <DialogDescription>Registra un distribuidor</DialogDescription>}</DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium" htmlFor="empresa-input">Razón Social *</Label>
            <Input
              id="empresa-input"
              placeholder="Ej: Alicorp S.A.C."
              value={form.empresa}
              onChange={(e) => set('empresa', e.target.value)}
              className="h-10"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium" htmlFor="nombre-input">Nombre Comercial *</Label>
            <Input
              id="nombre-input"
              placeholder="Ej: Distribuidora San Jorge"
              value={form.nombre}
              onChange={(e) => set('nombre', e.target.value)}
              className="h-10"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium" htmlFor="contacto-input">Contacto *</Label>
              <Input
                id="contacto-input"
                placeholder="Ej: Juan Ejecutivo"
                value={form.contacto}
                onChange={(e) => set('contacto', e.target.value)}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium" htmlFor="telefono-input">Teléfono WhatsApp *</Label>
              <Input
                id="telefono-input"
                placeholder="Ej: 51999999999"
                value={form.telefono}
                onChange={(e) => set('telefono', e.target.value)}
                className="h-10"
              />
            </div>
          </div>
        </div>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={close} className="w-full sm:w-auto">Cancelar</Button>
          <Button onClick={submit} disabled={saving} className="gap-1 w-full sm:w-auto"><CheckCircle2 className="h-4 w-4" />{saving ? '...' : 'Guardar'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Página Principal ────────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [productosData, setProductosData] = useState<ProductosResponse | null>(null);
  const [proveedoresData, setProveedoresData] = useState<ProveedorConConteo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingProductos, setLoadingProductos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [ultimaAct, setUltimaAct] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState('alertas');
  const [editProducto, setEditProducto] = useState<ProductoBase | null>(null);
  const [editProveedor, setEditProveedor] = useState<ProveedorConConteo | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error();
      setData(await res.json());
      setUltimaAct(new Date());
    } catch { setError('No se pudieron cargar los datos.'); }
    finally { setLoading(false); }
  }, []);

  const fetchProductos = useCallback(async (q = '', cat = '', est = '') => {
    setLoadingProductos(true);
    try {
      const p = new URLSearchParams();
      if (q) p.set('q', q);
      if (cat && cat !== 'todas') p.set('categoria', cat);
      if (est && est !== 'todos') p.set('estado', est);
      const res = await fetch(`/api/productos?${p}`);
      if (!res.ok) throw new Error();
      setProductosData(await res.json());
    } catch { toast.error('Error al cargar productos'); }
    finally { setLoadingProductos(false); }
  }, []);

  const fetchProveedores = useCallback(async () => {
    try {
      const res = await fetch('/api/proveedores');
      if (res.ok) setProveedoresData(await res.json());
    } catch { /* silent */ }
  }, []);

  const refreshAll = useCallback(() => {
    fetchDashboard();
    fetchProductos(busqueda, filtroCategoria, filtroEstado);
    fetchProveedores();
  }, [fetchDashboard, fetchProductos, fetchProveedores, busqueda, filtroCategoria, filtroEstado]);

  useEffect(() => { fetchDashboard(); fetchProveedores(); }, [fetchDashboard, fetchProveedores]);
  useEffect(() => { fetchProductos(busqueda, filtroCategoria, filtroEstado); }, [busqueda, filtroCategoria, filtroEstado, fetchProductos]);

  const updateStock = async (id: string, val: number) => {
    const res = await fetch(`/api/productos/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stockActual: val }) });
    if (res.ok) { toast.success('Stock actualizado'); refreshAll(); }
    else toast.error('Error al actualizar');
  };

  const deleteProducto = async (id: string, nombre: string) => {
    if (!confirm(`¿Eliminar "${nombre}"? Esta acción no se puede deshacer.`)) return;
    const res = await fetch(`/api/productos/${id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('Producto eliminado'); refreshAll(); }
    else toast.error('No se pudo eliminar');
  };

  const deleteProveedor = async (id: string, nombre: string) => {
    const res = await fetch(`/api/proveedores/${id}`, { method: 'DELETE' });
    const json = await res.json().catch(() => ({}));
    if (res.ok) { toast.success('Proveedor eliminado'); refreshAll(); }
    else toast.error((json as { error: string }).error || 'No se pudo eliminar');
  };

  const agotados = data?.alertas.filter((a) => a.estado === 'AGOTADO') ?? [];
  const porAgotarse = data?.alertas.filter((a) => a.estado === 'POR_AGOTARSE') ?? [];
  const nombreTienda = data?.tienda.nombre ?? 'Mi Tienda';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-white to-emerald-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950/20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-2.5">
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-1.5 sm:p-2 rounded-xl shadow-lg shadow-emerald-500/20"><Store className="h-4 w-4 sm:h-5 sm:w-5 text-white" /></div>
              <div><h1 className="text-sm sm:text-lg font-bold tracking-tight leading-tight">{data?.tienda.nombre ?? '...'}</h1><p className="text-[10px] text-muted-foreground hidden sm:block">Panel de Control de Inventario</p></div>
            </div>
            <div className="flex items-center gap-2">
              {ultimaAct && <span className="text-[10px] text-muted-foreground hidden md:block tabular-nums">{ultimaAct.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>}
              <Button variant="ghost" size="icon" onClick={refreshAll} disabled={loading} className="h-8 w-8"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* KPIs */}
        <section aria-label="Indicadores clave">
          {loading ? <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[1,2,3,4].map(i=><Card key={i}><CardContent className="p-4"><Skeleton className="h-8 w-16 mb-2" /><Skeleton className="h-3 w-24" /></CardContent></Card>)}</div> : error ? (
            <div className="flex flex-col items-center py-12"><CircleAlert className="h-12 w-12 text-muted-foreground mb-4" /><p className="text-sm mb-3">{error}</p><Button onClick={fetchDashboard} variant="outline" size="sm" className="gap-1"><RefreshCw className="h-3.5 w-3.5" />Reintentar</Button></div>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <KpiCard title="Total Productos" value={data!.kpis.totalProductos} description="Productos únicos" icon={Package} color="emerald" delay={0} />
                <KpiCard title="Proveedores" value={data!.kpis.totalProveedores} description="Distribuidores aliados" icon={Users} color="sky" delay={0.08} />
                <KpiCard title="Alertas" value={data!.kpis.alertasCriticas} description={data!.kpis.alertasCriticas > 0 ? 'Stock bajo o agotado' : 'Sin alertas'} icon={AlertTriangle} color={data!.kpis.alertasCriticas > 0 ? 'rose' : 'emerald'} delay={0.16} />
                <KpiCard title="Saludables" value={data!.kpis.productosSaludables} description="Stock suficiente" icon={CheckCircle2} color="emerald" delay={0.24} />
              </div>
              {data!.kpis.alertasCriticas > 0 && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><TrendingDown className="h-4 w-4 text-rose-600 flex-shrink-0" /><p className="text-xs text-rose-700 dark:text-rose-300"><strong>{agotados.length} agotado{agotados.length !== 1 ? 's' : ''}</strong> y <strong>{porAgotarse.length} crítico{porAgotarse.length !== 1 ? 's' : ''}</strong>. Clic en el stock para editar.</p></div>
                </motion.div>
              )}
            </>
          )}
        </section>

        {/* Tabs */}
        <section className="mt-5">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="flex items-center justify-between mb-3 gap-2">
              <TabsList>
                <TabsTrigger value="alertas" className="gap-1 text-xs sm:text-sm"><AlertTriangle className="h-3.5 w-3.5" />Alertas{data && data.kpis.alertasCriticas > 0 && <Badge variant="destructive" className="ml-0.5 text-[10px] px-1.5 py-0">{data.kpis.alertasCriticas}</Badge>}</TabsTrigger>
                <TabsTrigger value="productos" className="gap-1 text-xs sm:text-sm"><LayoutGrid className="h-3.5 w-3.5" />Productos</TabsTrigger>
                <TabsTrigger value="proveedores" className="gap-1 text-xs sm:text-sm"><Users className="h-3.5 w-3.5" />Proveedores</TabsTrigger>
                <TabsTrigger value="analisis" className="gap-1 text-xs sm:text-sm"><BarChart3 className="h-3.5 w-3.5" />Análisis</TabsTrigger>
              </TabsList>
              <ProductoFormDialog proveedores={proveedoresData} onSaved={refreshAll} />
            </div>

            {/* ── TAB ALERTAS ── */}
            <TabsContent value="alertas">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-base font-bold flex items-center gap-2">Alertas Críticas {data && <Badge variant="destructive" className="tabular-nums text-xs">{data.alertas.length}</Badge>}</h2>
                {data && data.alertas.length > 0 && <div className="flex items-center gap-2 text-[10px] text-muted-foreground"><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" />{agotados.length}</span><Separator orientation="vertical" className="h-3" /><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" />{porAgotarse.length}</span></div>}
              </div>
              {data && data.alertas.length > 0 ? (
                <ScrollArea className="max-h-[600px]"><div className="pr-3 space-y-2">
                  <AnimatePresence>{data.alertas.map((a, i) => {
                    const isAg = a.estado === 'AGOTADO';
                    const waUrl = buildWhatsAppUrl(a.proveedor.telefono, a.proveedor.contacto, nombreTienda, a.nombre, a.stockActual, a.stockMinimo);
                    return (
                      <motion.div key={a.id} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                        <Card className={`border ${isAg ? 'border-rose-300 bg-rose-50/50 dark:border-rose-800 dark:bg-rose-950/20' : 'border-amber-300 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20'}`}>
                          <CardContent className="p-3 sm:p-4">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                <div className={`mt-0.5 rounded-full p-1 flex-shrink-0 ${isAg ? 'bg-rose-100 dark:bg-rose-900/60' : 'bg-amber-100 dark:bg-amber-900/60'}`}>
                                  {isAg ? <X className="h-3.5 w-3.5 text-rose-600" /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h4 className="font-semibold text-sm truncate">{a.nombre}</h4>
                                    <Badge variant={ESTADO_BADGE[a.estado].variant} className={`text-[10px] font-bold px-1.5 py-0 ${ESTADO_BADGE[a.estado].cls}`}>{ESTADO_BADGE[a.estado].label}</Badge>
                                    {a.categoria && <Badge variant="outline" className="text-[10px] px-1.5 py-0">{a.categoria}</Badge>}
                                  </div>
                                  <div className="mt-1.5">
                                    <StockEditor value={a.stockActual} minimo={a.stockMinimo} onSave={(v) => updateStock(a.id, v)} />
                                    <p className="text-[10px] text-muted-foreground">mín: {a.stockMinimo} · {fmt(a.precio)}</p>
                                  </div>
                                  <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground"><Users className="h-3 w-3" />{a.proveedor.contacto} · {a.proveedor.empresa}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <TooltipProvider><Tooltip><TooltipTrigger asChild><Button onClick={() => window.open(waUrl, '_blank', 'noopener,noreferrer')} className="bg-[#25D366] hover:bg-[#1ebe57] text-white gap-1.5 h-8 text-xs shadow-md" size="sm">{WA_ICON}<span className="hidden sm:inline">Pedir</span></Button></TooltipTrigger><TooltipContent>Pedir a {a.proveedor.contacto}</TooltipContent></Tooltip></TooltipProvider>
                                <WhatsAppPreview alerta={a} nombreTienda={nombreTienda} />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}</AnimatePresence>
                </div></ScrollArea>
              ) : !loading && <div className="text-center py-14"><div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-full p-3 w-fit mx-auto mb-3"><Package className="h-7 w-7 text-emerald-500" /></div><h3 className="font-semibold">Todo en orden</h3><p className="text-xs text-muted-foreground mt-1">Todos los productos tienen stock suficiente.</p></div>}
            </TabsContent>

            {/* ── TAB PRODUCTOS ── */}
            <TabsContent value="productos">
              <div className="flex flex-col sm:flex-row gap-2 mb-3">
                <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="Buscar por nombre, código o proveedor..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9 h-9 text-sm" /></div>
                <div className="flex gap-2">
                  <Select value={filtroCategoria} onValueChange={setFiltroCategoria}><SelectTrigger className="w-[130px] h-9 text-xs"><Filter className="h-3 w-3 mr-1" /><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todas">Todas</SelectItem>{productosData?.categorias.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
                  <Select value={filtroEstado} onValueChange={setFiltroEstado}><SelectTrigger className="w-[120px] h-9 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos</SelectItem><SelectItem value="normal">Óptimo</SelectItem><SelectItem value="bajo">Crítico</SelectItem><SelectItem value="agotado">Agotado</SelectItem></SelectContent></Select>
                </div>
              </div>
              {productosData && <p className="text-[10px] text-muted-foreground mb-2 tabular-nums">{productosData.totalFiltrados} producto{productosData.totalFiltrados !== 1 ? 's' : ''}</p>}
              {loadingProductos ? <div className="space-y-2">{[1,2,3,4].map(i=><Skeleton key={i} className="h-12 w-full rounded-lg" />)}</div> : productosData && productosData.productos.length > 0 ? (
                <ScrollArea className="max-h-[500px]"><div className="rounded-xl border overflow-hidden">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-muted/50 sticky top-0 z-10"><tr>
                      <th className="text-left p-2.5 font-semibold">Producto</th>
                      <th className="text-left p-2.5 font-semibold hidden sm:table-cell">Categoría</th>
                      <th className="text-center p-2.5 font-semibold">Stock</th>
                      <th className="text-right p-2.5 font-semibold hidden md:table-cell">P. Compra</th>
                      <th className="text-right p-2.5 font-semibold hidden md:table-cell">P. Venta</th>
                      <th className="text-center p-2.5 font-semibold">Estado</th>
                      <th className="text-center p-2.5 font-semibold">Acciones</th>
                    </tr></thead>
                    <tbody>
                      {productosData.productos.map((p) => {
                        const eb = ESTADO_BADGE[p.estado];
                        const waUrl = buildWhatsAppUrl(p.proveedor.telefono, p.proveedor.contacto, nombreTienda, p.nombre, p.stockActual, p.stockMinimo);
                        return (
                          <tr key={p.id} className="border-t hover:bg-muted/30 transition-colors">
                            <td className="p-2.5"><div><p className="font-medium truncate max-w-[180px]">{p.nombre}</p>{p.codigoBarras && <p className="text-[10px] text-muted-foreground">{p.codigoBarras}</p>}</div></td>
                            <td className="p-2.5 hidden sm:table-cell">{p.categoria ? <Badge variant="outline" className="text-[10px]">{p.categoria}</Badge> : '—'}</td>
                            <td className="p-2.5 text-center"><StockEditor value={p.stockActual} minimo={p.stockMinimo} onSave={(v) => updateStock(p.id, v)} /></td>
                            <td className="p-2.5 text-right tabular-nums hidden md:table-cell">{fmt(p.precioCompra)}</td>
                            <td className="p-2.5 text-right tabular-nums hidden md:table-cell">{fmt(p.precioVenta)}</td>
                            <td className="p-2.5 text-center"><Badge variant={eb.variant} className={`text-[10px] font-bold ${eb.cls}`}>{eb.label}</Badge></td>
                            <td className="p-2.5 text-center">
                              <div className="flex items-center justify-center gap-0.5">
                                <TooltipProvider><Tooltip><TooltipTrigger asChild><Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setEditProducto(p)}><Pencil className="h-3 w-3" /></Button></TooltipTrigger><TooltipContent>Editar</TooltipContent></Tooltip></TooltipProvider>
                                {(p.estado === 'AGOTADO' || p.estado === 'POR_AGOTARSE') && (
                                  <TooltipProvider><Tooltip><TooltipTrigger asChild><Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-[#25D366] hover:text-[#1ebe57] hover:bg-[#25D366]/10" onClick={() => window.open(waUrl, '_blank', 'noopener,noreferrer')}>{WA_ICON}</Button></TooltipTrigger><TooltipContent>Pedir por WhatsApp</TooltipContent></Tooltip></TooltipProvider>
                                )}
                                <TooltipProvider><Tooltip><TooltipTrigger asChild><Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive hover:text-destructive/80" onClick={() => deleteProducto(p.id, p.nombre)}><Trash2 className="h-3 w-3" /></Button></TooltipTrigger><TooltipContent>Eliminar</TooltipContent></Tooltip></TooltipProvider>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div></ScrollArea>
              ) : !loadingProductos && <div className="text-center py-12"><Search className="h-7 w-7 text-muted-foreground mx-auto mb-2" /><p className="text-xs text-muted-foreground">Sin resultados.</p></div>}
            </TabsContent>

            {/* ── TAB PROVEEDORES ── */}
            <TabsContent value="proveedores">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold">Directorio de Proveedores</h2>
                <ProveedorFormDialog onSaved={refreshAll} />
              </div>
              <ScrollArea className="max-h-[500px]"><div className="grid gap-2 pr-3">
                {proveedoresData.length === 0 ? <div className="text-center py-12"><Users className="h-7 w-7 text-muted-foreground mx-auto mb-2" /><p className="text-xs text-muted-foreground">Sin proveedores registrados.</p></div> : proveedoresData.map((prov) => (
                  <Card key={prov.id} className="hover:shadow-sm transition-shadow">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <div className="bg-sky-100 dark:bg-sky-900/60 p-1.5 rounded-lg flex-shrink-0"><Store className="h-4 w-4 text-sky-600 dark:text-sky-400" /></div>
                            <div className="min-w-0">
                              <h4 className="font-semibold text-sm truncate">{prov.nombre}</h4>
                              <p className="text-xs text-muted-foreground truncate">{prov.empresa}</p>
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground sm:ml-10">
                            <span className="flex items-center gap-1"><Users className="h-3 w-3" />{prov.contacto}</span>
                            <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{prov.telefono}</span>
                            <span className="flex items-center gap-1"><Package className="h-3 w-3" />{prov._count.productos} producto{prov._count.productos !== 1 ? 's' : ''}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <TooltipProvider><Tooltip><TooltipTrigger asChild><Button size="sm" variant="ghost" className="h-8 text-[#25D366] hover:text-[#1ebe57] hover:bg-[#25D366]/10 gap-1" onClick={() => window.open(`https://wa.me/${prov.telefono.replace(/[^0-9]/g, '')}`, '_blank', 'noopener,noreferrer')}>{WA_ICON}<span className="hidden sm:inline text-[10px]">WhatsApp</span></Button></TooltipTrigger><TooltipContent>Chatear con {prov.contacto}</TooltipContent></Tooltip></TooltipProvider>
                          <TooltipProvider><Tooltip><TooltipTrigger asChild><Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => setEditProveedor(prov)}><Pencil className="h-3 w-3" /></Button></TooltipTrigger><TooltipContent>Editar</TooltipContent></Tooltip></TooltipProvider>
                          <TooltipProvider><Tooltip><TooltipTrigger asChild><Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive/80" onClick={() => deleteProveedor(prov.id, prov.empresa)}><Trash2 className="h-3 w-3" /></Button></TooltipTrigger><TooltipContent>Eliminar</TooltipContent></Tooltip></TooltipProvider>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div></ScrollArea>
            </TabsContent>

            {/* ── TAB ANÁLISIS ── */}
            <TabsContent value="analisis">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {productosData?.statsPorCategoria && productosData.statsPorCategoria.length > 0 && (
                  <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-semibold flex items-center gap-2"><BarChart3 className="h-4 w-4 text-muted-foreground" />Estado por Categoría</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={productosData.statsPorCategoria.map((s) => ({ name: s.categoria.length > 10 ? s.categoria.slice(0, 10) + '…' : s.categoria, fullName: s.categoria, Saludables: s.total - s.enRiesgo, 'En Riesgo': s.enRiesgo }))} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="name" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} allowDecimals={false} /><RechartsTooltip contentStyle={{ borderRadius: '8px', fontSize: '11px' }} labelFormatter={(_, p) => p?.[0]?.payload?.fullName ?? ''} /><Bar dataKey="Saludables" stackId="a" fill="#10b981" /><Bar dataKey="En Riesgo" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></CardContent></Card>
                )}
                {data && (
                  <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-semibold flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-muted-foreground" />Salud del Inventario</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{ name: 'Saludables', value: data.kpis.productosSaludables, fill: '#10b981' }, { name: 'Críticos', value: porAgotarse.length, fill: '#f59e0b' }, { name: 'Agotados', value: agotados.length, fill: '#f43f5e' }]} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>{[0,1,2].map((i) => <Cell key={i} fill={['#10b981', '#f59e0b', '#f43f5e'][i]} />)}</Pie><RechartsTooltip contentStyle={{ borderRadius: '8px', fontSize: '11px' }} /><Legend iconSize={10} wrapperStyle={{ fontSize: '11px' }} /></PieChart></ResponsiveContainer></div></CardContent></Card>
                )}
              </div>
              {data && data.alertas.length > 0 && (
                <Card className="mt-4"><CardHeader className="pb-2"><CardTitle className="text-sm font-semibold flex items-center gap-2"><AlertCircle className="h-4 w-4 text-muted-foreground" />Proveedores con Alertas</CardTitle></CardHeader><CardContent>
                  <div className="space-y-2">
                    {Array.from(new Map(data.alertas.map((a) => [a.proveedor.telefono, { p: a.proveedor, items: data.alertas.filter((al) => al.proveedor.telefono === a.proveedor.telefono) }])).values()).sort((a, b) => b.items.length - a.items.length).map(({ p, items }) => (
                      <div key={p.telefono} className="flex items-center justify-between bg-muted/50 rounded-lg p-2.5">
                        <div><p className="font-medium text-xs">{p.contacto}</p><p className="text-[10px] text-muted-foreground">{p.empresa}</p></div>
                        <div className="flex items-center gap-2">
                          <Badge variant="destructive" className="text-[10px]">{items.length}</Badge>
                          <Button size="sm" variant="ghost" className="h-7 text-[#25D366] hover:bg-[#25D366]/10" onClick={() => { items.forEach((it) => window.open(buildWhatsAppUrl(it.proveedor.telefono, it.proveedor.contacto, nombreTienda, it.nombre, it.stockActual, it.stockMinimo), '_blank', 'noopener,noreferrer')); toast.success(`${items.length} pedidos enviados`); }}>{WA_ICON}</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent></Card>
              )}
            </TabsContent>
          </Tabs>
        </section>
      </main>

      {/* Modales de edición */}
      {editProducto && <ProductoFormDialog proveedores={proveedoresData} onSaved={() => { setEditProducto(null); refreshAll(); }} editData={editProducto} />}
      {editProveedor && <ProveedorFormDialog onSaved={() => { setEditProveedor(null); refreshAll(); }} editData={editProveedor} />}

      {/* Footer */}
      <footer className="border-t border-border bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-1 text-[10px] sm:text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5"><Store className="h-3 w-3" /><span>{nombreTienda} — Sistema de Gestión</span></div>
            <span className="tabular-nums">{ultimaAct ? `Actualizado: ${ultimaAct.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : '—'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}