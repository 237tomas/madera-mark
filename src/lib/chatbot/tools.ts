import "server-only";
import type OpenAI from "openai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { formatCLP, formatMedida } from "@/lib/format";
import {
  formatearRangoChile,
  periodoSchema,
  resolverPeriodo,
  type Periodo,
} from "@/lib/chatbot/fechas";

// Catálogo de herramientas de SOLO LECTURA que el chatbot puede invocar sobre el
// dominio del aserradero (ProductoMadera, Venta, VentaItem, Gasto, Cliente).
// Cada herramienta valida su entrada con Zod y ejecuta EXCLUSIVAMENTE consultas
// de lectura de Prisma (findMany / findFirst / aggregate / groupBy / count).
// Aquí no debe existir ningún método de escritura ni SQL crudo:
// `scripts/check-chatbot-readonly.mjs` lo verifica en cada build.

type ToolDef = OpenAI.Chat.Completions.ChatCompletionTool;

type Herramienta = {
  nombre: string;
  definicion: ToolDef;
  ejecutar: (argumentosJson: string) => Promise<unknown>;
};

function crearHerramienta<S extends z.ZodType>(opts: {
  nombre: string;
  descripcion: string;
  parametros: Record<string, unknown>;
  schema: S;
  ejecutar: (datos: z.infer<S>) => Promise<unknown>;
}): Herramienta {
  return {
    nombre: opts.nombre,
    definicion: {
      type: "function",
      function: {
        name: opts.nombre,
        description: opts.descripcion,
        parameters: opts.parametros,
      },
    },
    async ejecutar(argumentosJson: string) {
      let bruto: unknown;
      try {
        bruto = JSON.parse(argumentosJson || "{}");
      } catch {
        return { error: "Los argumentos no son un JSON válido." };
      }

      const parsed = opts.schema.safeParse(bruto);
      if (!parsed.success) {
        return {
          error: "Parámetros inválidos para la herramienta.",
          detalle: parsed.error.issues.map((i) => i.message),
        };
      }

      try {
        return await opts.ejecutar(parsed.data);
      } catch (error) {
        return {
          error:
            error instanceof Error
              ? error.message
              : "No se pudo ejecutar la consulta.",
        };
      }
    },
  };
}

const periodoJsonSchema = {
  type: "object",
  description:
    "Período de tiempo. Para períodos relativos usa 'tipo'; para fechas exactas usa 'tipo':'rango' con 'desde' y 'hasta'. Si se omite, se asume el mes actual.",
  properties: {
    tipo: {
      type: "string",
      enum: [
        "mes_actual",
        "mes_pasado",
        "trimestre_actual",
        "trimestre_pasado",
        "anio_actual",
        "ultimas_semanas",
        "ultimos_dias",
        "rango",
      ],
    },
    n: {
      type: "integer",
      description:
        "Cantidad de semanas o días. Solo para 'ultimas_semanas' o 'ultimos_dias'.",
    },
    desde: {
      type: "string",
      description: "Fecha de inicio (YYYY-MM-DD). Solo para 'rango'.",
    },
    hasta: {
      type: "string",
      description: "Fecha de fin inclusiva (YYYY-MM-DD). Solo para 'rango'.",
    },
  },
  required: ["tipo"],
  additionalProperties: false,
} as const;

const PERIODO_POR_DEFECTO: Periodo = { tipo: "mes_actual" };

// Normalización igual a la del buscador de la UI: sin tildes, sin mayúsculas.
// Así "acuna" encuentra a "Acuña" y "pino" a "Pino".
function normalizarTexto(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function normalizarRut(valor: string): string {
  return valor.replace(/[^0-9kK]/g, "").toLowerCase();
}

// --- Stock de madera -------------------------------------------------------

const buscarProducto = crearHerramienta({
  nombre: "buscarProducto",
  descripcion:
    "Busca productos de madera por tipo o medida (ignora mayúsculas y tildes) y devuelve su stock disponible y precio unitario. Úsala para preguntas de stock como '¿cuánto pino me queda?'. Devuelve además 'stockTotal', la suma de unidades de las coincidencias.",
  parametros: {
    type: "object",
    properties: {
      consulta: {
        type: "string",
        description:
          "Texto a buscar en el tipo o medida del producto (ej: 'pino', 'roble', '2x5').",
      },
    },
    required: ["consulta"],
    additionalProperties: false,
  },
  schema: z.object({ consulta: z.string().trim().min(1) }),
  async ejecutar({ consulta }) {
    const buscado = normalizarTexto(consulta);

    // El catálogo es pequeño: traemos todo y filtramos en memoria para ignorar
    // tildes y poder comparar contra el texto de la medida.
    const productos = await prisma.productoMadera.findMany({
      select: {
        id: true,
        tipo: true,
        espesorPulg: true,
        anchoPulg: true,
        largoMetros: true,
        precioUnit: true,
        cantidad: true,
        activo: true,
      },
      orderBy: [{ activo: "desc" }, { tipo: "asc" }],
    });

    const coincidencias = productos.filter((p) => {
      const medida = formatMedida(p.espesorPulg, p.anchoPulg, p.largoMetros);
      const texto = normalizarTexto(`${p.tipo} ${medida}`);
      return texto.includes(buscado);
    });

    const stockTotal = coincidencias.reduce((acc, p) => acc + p.cantidad, 0);

    return {
      encontrados: coincidencias.length,
      stockTotal,
      productos: coincidencias.slice(0, 20).map((p) => ({
        id: p.id,
        tipo: p.tipo,
        medida: formatMedida(p.espesorPulg, p.anchoPulg, p.largoMetros),
        stock: p.cantidad,
        precioUnit: p.precioUnit,
        precioUnitTexto: formatCLP(p.precioUnit),
        activo: p.activo,
      })),
      ...(coincidencias.length === 0
        ? {
            sugerencia:
              "Sin coincidencias: dile al usuario que no encontraste ese producto y ofrece buscar por otro tipo o medida.",
          }
        : {}),
    };
  },
});

// --- Resumen del período (ingresos, ganancia, gastos) ----------------------

const resumenPeriodo = crearHerramienta({
  nombre: "resumenPeriodo",
  descripcion:
    "Resumen financiero de un período: ingresos por ventas, ganancia y gastos. La ganancia es la suma de las ventas del período (los gastos se muestran aparte y NO se restan). Úsala para '¿cuánta ganancia llevo este mes?' o '¿cuánto vendí este mes?'.",
  parametros: {
    type: "object",
    properties: { periodo: periodoJsonSchema },
    additionalProperties: false,
  },
  schema: z.object({ periodo: periodoSchema.optional() }),
  async ejecutar({ periodo }) {
    const { desde, hasta, etiqueta } = resolverPeriodo(periodo ?? PERIODO_POR_DEFECTO);

    const [ventas, gastos] = await Promise.all([
      prisma.venta.aggregate({
        where: { createdAt: { gte: desde, lt: hasta } },
        _sum: { montoTotal: true },
        _count: { _all: true },
      }),
      prisma.gasto.aggregate({
        where: { createdAt: { gte: desde, lt: hasta } },
        _sum: { monto: true },
        _count: { _all: true },
      }),
    ]);

    const ingresos = ventas._sum.montoTotal ?? 0;
    const totalGastos = gastos._sum.monto ?? 0;

    return {
      periodo: etiqueta,
      rangoFechas: formatearRangoChile(desde, hasta),
      ventas: ventas._count._all,
      ingresos,
      ingresosTexto: formatCLP(ingresos),
      ganancia: ingresos,
      gananciaTexto: formatCLP(ingresos),
      gastos: totalGastos,
      gastosTexto: formatCLP(totalGastos),
      nota: "La ganancia equivale a las ventas acumuladas del período; los gastos se informan por separado y no se restan.",
    };
  },
});

// --- Gastos por categoría --------------------------------------------------

const gastosPorCategoria = crearHerramienta({
  nombre: "gastosPorCategoria",
  descripcion:
    "Suma de gastos de un período, agrupada por categoría. Si se indica 'categoria', filtra solo las que coincidan (ignora mayúsculas y tildes). Úsala para '¿cuánto gasté en insumos este mes?'.",
  parametros: {
    type: "object",
    properties: {
      periodo: periodoJsonSchema,
      categoria: {
        type: "string",
        description:
          "Nombre (parcial) de la categoría a filtrar, ej: 'insumos', 'personal'. Opcional.",
      },
    },
    additionalProperties: false,
  },
  schema: z.object({
    periodo: periodoSchema.optional(),
    categoria: z.string().trim().min(1).optional(),
  }),
  async ejecutar({ periodo, categoria }) {
    const { desde, hasta, etiqueta } = resolverPeriodo(periodo ?? PERIODO_POR_DEFECTO);

    const grupos = await prisma.gasto.groupBy({
      by: ["categoria"],
      where: { createdAt: { gte: desde, lt: hasta } },
      _sum: { monto: true },
      _count: { _all: true },
    });

    let filas = grupos.map((g) => ({
      categoria: g.categoria,
      total: g._sum.monto ?? 0,
      gastos: g._count._all,
    }));

    if (categoria) {
      const filtro = normalizarTexto(categoria);
      filas = filas.filter((f) => normalizarTexto(f.categoria).includes(filtro));
    }

    filas.sort((a, b) => b.total - a.total);
    const totalGeneral = filas.reduce((acc, f) => acc + f.total, 0);

    return {
      periodo: etiqueta,
      rangoFechas: formatearRangoChile(desde, hasta),
      ...(categoria ? { filtroCategoria: categoria } : {}),
      totalGeneral,
      totalGeneralTexto: formatCLP(totalGeneral),
      categorias: filas.map((f) => ({
        categoria: f.categoria,
        total: f.total,
        totalTexto: formatCLP(f.total),
        gastos: f.gastos,
      })),
      ...(filas.length === 0
        ? { sugerencia: "No hay gastos que coincidan en ese período." }
        : {}),
    };
  },
});

// --- Clientes --------------------------------------------------------------

const buscarCliente = crearHerramienta({
  nombre: "buscarCliente",
  descripcion:
    "Busca clientes (compradores) por nombre parcial o RUT, ignorando mayúsculas y tildes. Devuelve sus datos de contacto. Úsala para '¿cuál es el teléfono de X?'. Si hay más de un resultado, pregunta al usuario cuál antes de continuar.",
  parametros: {
    type: "object",
    properties: {
      consulta: {
        type: "string",
        description: "Nombre (parcial) o RUT del cliente a buscar.",
      },
    },
    required: ["consulta"],
    additionalProperties: false,
  },
  schema: z.object({ consulta: z.string().trim().min(1) }),
  async ejecutar({ consulta }) {
    const nombreBuscado = normalizarTexto(consulta);
    const rutBuscado = normalizarRut(consulta);

    const todos = await prisma.cliente.findMany({
      select: {
        id: true,
        nombre: true,
        rut: true,
        telefonoWhatsapp: true,
        activo: true,
        notas: true,
      },
      orderBy: { nombre: "asc" },
    });

    const coincidencias = todos.filter((c) => {
      if (nombreBuscado.length > 0 && normalizarTexto(c.nombre).includes(nombreBuscado)) {
        return true;
      }
      return rutBuscado.length >= 2 && normalizarRut(c.rut).includes(rutBuscado);
    });

    coincidencias.sort((a, b) => {
      const aEmpieza = normalizarTexto(a.nombre).startsWith(nombreBuscado) ? 0 : 1;
      const bEmpieza = normalizarTexto(b.nombre).startsWith(nombreBuscado) ? 0 : 1;
      return aEmpieza - bEmpieza || a.nombre.localeCompare(b.nombre, "es");
    });

    const sugerencia =
      coincidencias.length === 0
        ? "Sin coincidencias: dile al usuario que no encontraste el cliente y ofrece buscar por RUT o con otra grafía."
        : coincidencias.length > 1
          ? "Hay varios candidatos: antes de usar otras herramientas, pregunta al usuario cuál es, nombrando cada uno con su RUT."
          : undefined;

    return {
      encontrados: coincidencias.length,
      clientes: coincidencias.slice(0, 10).map((c) => ({
        id: c.id,
        nombre: c.nombre,
        rut: c.rut,
        telefonoWhatsapp: c.telefonoWhatsapp,
        activo: c.activo,
        notas: c.notas ? c.notas.slice(0, 200) : null,
      })),
      ...(sugerencia ? { sugerencia } : {}),
    };
  },
});

const topClientes = crearHerramienta({
  nombre: "topClientes",
  descripcion:
    "Ranking de clientes que más compraron (por monto total de ventas) en un período, de mayor a menor. Útil para '¿quién es mi mejor cliente?'. 'limite' es cuántos devolver (por defecto 1).",
  parametros: {
    type: "object",
    properties: {
      periodo: periodoJsonSchema,
      limite: {
        type: "integer",
        description: "Cuántos clientes devolver (1 a 10). Por defecto 1.",
      },
    },
    additionalProperties: false,
  },
  schema: z.object({
    periodo: periodoSchema.optional(),
    limite: z.number().int().positive().max(10).optional(),
  }),
  async ejecutar({ periodo, limite }) {
    const { desde, hasta, etiqueta } = resolverPeriodo(periodo ?? PERIODO_POR_DEFECTO);
    const rangoFechas = formatearRangoChile(desde, hasta);

    const grupos = await prisma.venta.groupBy({
      by: ["clienteId"],
      where: { createdAt: { gte: desde, lt: hasta } },
      _sum: { montoTotal: true },
      _count: { _all: true },
      orderBy: { _sum: { montoTotal: "desc" } },
      take: limite ?? 1,
    });

    if (grupos.length === 0) {
      return { periodo: etiqueta, rangoFechas, resultados: [] };
    }

    const ids = grupos.map((g) => g.clienteId);
    const clientes = await prisma.cliente.findMany({
      where: { id: { in: ids } },
      select: { id: true, nombre: true, rut: true },
    });
    const clientePorId = new Map(clientes.map((c) => [c.id, c]));

    return {
      periodo: etiqueta,
      rangoFechas,
      resultados: grupos.map((g, i) => {
        const monto = g._sum.montoTotal ?? 0;
        const cliente = clientePorId.get(g.clienteId);
        return {
          posicion: i + 1,
          clienteId: g.clienteId,
          nombre: cliente?.nombre ?? "(desconocido)",
          rut: cliente?.rut ?? null,
          ventas: g._count._all,
          totalComprado: monto,
          totalCompradoTexto: formatCLP(monto),
        };
      }),
    };
  },
});

const listaHerramientas: Herramienta[] = [
  buscarProducto,
  resumenPeriodo,
  gastosPorCategoria,
  buscarCliente,
  topClientes,
];

const HERRAMIENTAS = new Map(listaHerramientas.map((h) => [h.nombre, h]));

export const definicionesOpenAI: ToolDef[] = listaHerramientas.map(
  (h) => h.definicion,
);

export async function ejecutarHerramienta(
  nombre: string,
  argumentosJson: string,
): Promise<unknown> {
  const herramienta = HERRAMIENTAS.get(nombre);
  if (!herramienta) {
    return { error: `Herramienta desconocida: ${nombre}` };
  }
  return herramienta.ejecutar(argumentosJson);
}
