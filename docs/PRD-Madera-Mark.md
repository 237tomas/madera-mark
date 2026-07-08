# PRD — Madera-Mark

**Producto:** App web para la gestión administrativa de un aserradero (banco aserradero) que produce madera redimensionada para venta a clientes.
**Autor:** Thomás
**Estado:** Borrador v1

---

## 1. Problema

Hoy toda la administración del aserradero se lleva **en cuadernos de papel**. Ahí se anota todo: pedidos, cantidades, precios, medidas de cada madera, stock, ventas, facturas, pagos y gastos.

Evidencia (relatada directamente por el dueño, que es quien lleva los cuadernos hoy):

- **Consultar un dato es lento.** Para saber cuánto stock queda o cuánto se ganó en el mes hay que hojear el cuaderno buscando a mano.
- **La información no está siempre disponible.** El cuaderno no se puede tener en cualquier lugar; si no está a mano, no hay forma de consultar.
- **Riesgo de pérdida total.** Si el cuaderno se pierde o se daña, se pierde toda la información del negocio. No existe respaldo.

Nota: esta evidencia viene de la observación directa del dueño y del administrador, no de un estudio con varios clientes. Es un PRD basado en la experiencia real de sus dos únicos usuarios.

El problema **no es el volumen** (el negocio es pequeño, ~10 clientes al mes). El problema es el **acceso rápido, la disponibilidad y la seguridad** de la información.

---

## 2. Objetivos

- Reducir el tiempo de consultar un dato clave (stock, ganancia del mes, gastos del mes) de **varios minutos hojeando el cuaderno a menos de 5 segundos**.
- Eliminar el riesgo de pérdida total: **100% de la información respaldada en la nube**, cero pérdidas por cuaderno extraviado o dañado.
- Permitir consultar la información **desde cualquier lugar**, sin depender del cuaderno físico, para los 2 usuarios.

---

## 3. Usuarios objetivo

Dos personas concretas:

- **El dueño del aserradero** (registra y consulta el día a día).
- **El administrador de apoyo** (Thomás).

Negocio pequeño, ~10 clientes al mes. No hay más usuarios previstos por ahora.

---

## 4. Requisitos

Prioridades:
- **P0** — Imprescindible. Sin esto, la app no sirve.
- **P1** — Importante. Se puede lanzar sin esto, pero queda a medias. Idealmente en el mismo ciclo.
- **P2** — Deseable. Puede venir después.

**P0**

- El usuario puede registrar y consultar el **stock de madera** (tipo, medidas y cantidad disponible).
- El usuario puede registrar **ventas/pedidos** de un cliente (cliente, cantidad, medidas y precio).
- El usuario puede registrar **gastos** del negocio (insumos para las máquinas, personal contratado temporalmente).
- Existe una **pantalla de resumen del mes** que muestra de un vistazo: stock actual, ingresos, gastos y ganancia.
- Toda la información se guarda **en la nube** y es accesible desde teléfono o computador por los 2 usuarios.

**P1**

- El usuario puede registrar **facturas y pagos** e identificar quién ya pagó y quién debe.
- El usuario puede ver una **lista de clientes** con su historial de compras.

**P2**

- Generar reportes descargables (por ejemplo, un PDF del resumen mensual).
- Aviso de **stock bajo** cuando un tipo de madera baja de cierta cantidad.
- Gráficos simples de tendencia (ventas y gastos por mes).

---

## 5. Métricas de éxito

- **Rapidez de consulta:** cualquier dato clave se obtiene en **menos de 5 segundos**. Contra-métrica: que registrar un dato nuevo no tome más de 1 minuto (no ganar velocidad de lectura a costa de que anotar sea tedioso).
- **Adopción:** el **100% de las ventas y gastos nuevos** se registran en la app (cero en cuaderno) dentro de las primeras **4 semanas** de uso. Contra-métrica: sin aumentar los errores de registro respecto al cuaderno.
- **Seguridad de la información:** **cero pérdidas** de datos, gracias al respaldo en la nube.

---

## 6. Fuera de alcance

Lo que Madera-Mark **no** va a hacer (al menos en esta versión), y por qué:

- **No es un sistema de contabilidad ni de facturación tributaria** (tipo SII). Es una herramienta de gestión interna, no reemplaza al contador.
- **No es una tienda online.** Los clientes no entran a comprar; la usan solo el dueño y el administrador.
- **No maneja sueldos ni nómina completa** de empleados fijos. Solo registra el gasto de personal contratado de forma temporal.
- **No controla las máquinas ni la producción automáticamente** (sin sensores ni conexión a los equipos). Los datos se ingresan a mano.
- **No incluye roles ni permisos complejos.** Por ahora son solo 2 usuarios con acceso completo.

---

## 7. Preguntas abiertas

- **¿Cómo se calcula exactamente la "ganancia"?** ¿Precio de venta menos qué costos? (definir: dueño + Thomás)
- **¿En qué unidad se mide la madera?** (unidades, pulgadas, metros, metros cúbicos). Hay que fijar una unidad clara. (definir: dueño)
- **¿Hace falta registrar de dónde viene la madera** (proveedores) o eso queda fuera por ahora? (definir: dueño)
- **¿Las boletas/facturas se emiten por otro sistema o deben salir desde la app?** (definir: Thomás)

---

*Escrito siguiendo la metodología de PRD breve (problema con evidencia → objetivos medibles → requisitos priorizados → límites claros).*
