## ADDED Requirements

### Requirement: Registrar una venta con varias líneas de producto

El sistema SHALL permitir registrar una venta asociada a un cliente activo, compuesta por una o más líneas. Cada línea SHALL indicar un producto de madera (que define su tipo y medida), una cantidad y un precio unitario (con el precio del producto como valor por defecto editable). El sistema SHALL calcular el subtotal de cada línea como cantidad por precio unitario, y el monto total de la venta como la suma de los subtotales; SHALL registrar la fecha en hora de Chile.

#### Scenario: Venta de varios productos registrada exitosamente

- **WHEN** un usuario selecciona un cliente activo, agrega dos líneas con productos distintos (por ejemplo pino 2x5" y roble 2x4") con stock suficiente y confirma
- **THEN** el sistema crea la venta con sus dos líneas, guarda el subtotal de cada una y el monto total como su suma, y muestra un mensaje de éxito

#### Scenario: Venta de una sola línea

- **WHEN** un usuario registra una venta con un único producto y cantidad
- **THEN** el sistema crea la venta con una línea y el monto total igual a su subtotal

#### Scenario: Cliente ausente o venta sin líneas

- **WHEN** un usuario intenta registrar una venta sin cliente seleccionado o sin ninguna línea de producto
- **THEN** el sistema rechaza el registro y muestra el error de validación correspondiente

### Requirement: Descontar stock por cada línea al registrar una venta

El sistema SHALL descontar del stock de cada producto la cantidad de su línea, en la misma operación en que registra la venta, de forma que la cantidad disponible refleje siempre las ventas ya registradas.

#### Scenario: El stock de cada producto disminuye tras la venta

- **WHEN** se registra una venta con 10 unidades del producto A (que tenía 50) y 5 unidades del producto B (que tenía 20)
- **THEN** el sistema deja el producto A con 40 y el producto B con 15 unidades disponibles

### Requirement: Impedir vender más que el stock disponible

El sistema SHALL rechazar la venta completa si cualquiera de sus líneas supera el stock disponible de su producto, sin modificar el inventario de ningún producto de la venta.

#### Scenario: Una línea supera el stock

- **WHEN** un usuario registra una venta donde una línea pide 60 unidades de un producto que solo tiene 50 disponibles
- **THEN** el sistema rechaza la venta completa, no descuenta stock de ninguna línea y muestra un mensaje indicando stock insuficiente para ese producto
