## ADDED Requirements

### Requirement: Registrar un producto de madera con espesor y ancho en pulgadas y largo en metros

El sistema SHALL permitir crear un producto de madera con un tipo (por ejemplo, pino o roble), el espesor y el ancho expresados en **pulgadas** y el largo expresado en **metros** (con decimales, p. ej. 3,20), un precio unitario en pesos chilenos (entero) y una cantidad inicial disponible. El espesor y el ancho SHALL almacenarse en pulgadas y el largo SHALL almacenarse en metros.

#### Scenario: Alta exitosa de un producto

- **WHEN** un usuario autenticado envía tipo, espesor y ancho en pulgadas, largo en metros, precio unitario y cantidad inicial
- **THEN** el sistema crea el producto con esa cantidad como stock disponible y muestra un mensaje de éxito

#### Scenario: Largo con decimales

- **WHEN** un usuario ingresa un largo de 3,20 metros para un tablón de 2x5 pulgadas
- **THEN** el sistema acepta el decimal y guarda el largo como 3,20 metros

#### Scenario: Cantidad o precio inválidos

- **WHEN** un usuario envía una cantidad negativa o un precio no numérico
- **THEN** el sistema rechaza el alta y muestra el error de validación correspondiente

### Requirement: Consultar el stock disponible

El sistema SHALL mostrar la lista de productos de madera con su tipo, sus medidas (espesor y ancho en pulgadas, largo en metros), precio unitario y cantidad actualmente disponible.

#### Scenario: Ver el stock

- **WHEN** un usuario autenticado abre la pantalla de stock
- **THEN** el sistema lista cada producto con su medida en el formato espesor x ancho pulgadas x largo metros (p. ej. "2x5 pulgadas x 3,20 m") y su cantidad disponible actual

### Requirement: Ajustar la cantidad en stock

El sistema SHALL permitir ajustar manualmente la cantidad disponible de un producto (por ejemplo, para registrar producción entrante o corregir un conteo), quedando esa cantidad como el nuevo stock disponible.

#### Scenario: Ingreso de producción

- **WHEN** un usuario aumenta la cantidad disponible de un producto en una cifra determinada
- **THEN** el sistema actualiza el stock disponible sumando esa cantidad

#### Scenario: Corrección a la baja

- **WHEN** un usuario reduce la cantidad disponible de un producto
- **THEN** el sistema actualiza el stock disponible sin permitir que quede negativo
