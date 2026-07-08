## ADDED Requirements

### Requirement: Registrar un gasto del negocio

El sistema SHALL permitir registrar un gasto con una categoría (insumos de máquinas o personal contratado temporalmente), una descripción, un monto en pesos chilenos (entero) y una fecha registrada en hora de Chile.

#### Scenario: Gasto registrado exitosamente

- **WHEN** un usuario autenticado ingresa categoría, descripción y monto válido
- **THEN** el sistema crea el gasto con la fecha actual en hora de Chile y muestra un mensaje de éxito

#### Scenario: Monto o categoría inválidos

- **WHEN** un usuario ingresa un monto no positivo o una categoría no permitida
- **THEN** el sistema rechaza el registro y muestra el error de validación correspondiente

### Requirement: Consultar los gastos

El sistema SHALL mostrar la lista de gastos registrados con su categoría, descripción, monto y fecha.

#### Scenario: Ver los gastos

- **WHEN** un usuario autenticado abre la pantalla de gastos
- **THEN** el sistema lista los gastos registrados ordenados por fecha, del más reciente al más antiguo
