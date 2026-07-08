## ADDED Requirements

### Requirement: Mostrar el resumen del mes

El sistema SHALL ofrecer una pantalla de resumen que muestre de un vistazo, para el mes en curso: el stock actual, los ingresos del mes, los gastos del mes y la ganancia. Los datos SHALL obtenerse en menos de 5 segundos de lectura para el usuario.

#### Scenario: Ver el resumen del mes en curso

- **WHEN** un usuario autenticado abre la pantalla de resumen
- **THEN** el sistema muestra el stock actual, los ingresos del mes, los gastos del mes y la ganancia del mes en curso

#### Scenario: Mes sin movimientos

- **WHEN** el mes en curso no tiene ventas ni gastos registrados
- **THEN** el sistema muestra ingresos, gastos y ganancia en cero, y el stock actual disponible

### Requirement: Calcular la ganancia como ventas acumuladas del período

El sistema SHALL calcular la ganancia del período como la suma de los montos de las ventas registradas en ese período (ventas acumuladas hasta el momento). Los gastos del período SHALL mostrarse por separado y NO SHALL restarse de la ganancia en esta fase.

#### Scenario: Ganancia igual a las ventas del mes

- **WHEN** el mes tiene ventas por un total determinado y además hay gastos registrados
- **THEN** el sistema muestra como ganancia la suma de las ventas del mes, y muestra los gastos como una cifra aparte

### Requirement: Agrupar el resumen por mes calendario en hora de Chile

El sistema SHALL determinar a qué mes pertenece cada venta y cada gasto usando la hora de Chile (America/Santiago), no la hora UTC de almacenamiento.

#### Scenario: Venta cerca del cambio de día

- **WHEN** una venta se registra en un instante que en UTC cae en un mes distinto al de la hora de Chile
- **THEN** el sistema la contabiliza en el mes correspondiente a la hora de Chile
