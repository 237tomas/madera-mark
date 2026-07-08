## ADDED Requirements

### Requirement: Registrar un cliente comprador

El sistema SHALL permitir a un usuario autenticado crear un cliente comprador con nombre, RUT, teléfono de WhatsApp y notas opcionales. El RUT SHALL ser único entre los clientes.

#### Scenario: Alta exitosa de un cliente

- **WHEN** un usuario autenticado envía el formulario con nombre, RUT válido y teléfono
- **THEN** el sistema crea el cliente con estado activo y redirige mostrando un mensaje de éxito

#### Scenario: RUT duplicado

- **WHEN** un usuario intenta crear un cliente con un RUT que ya existe
- **THEN** el sistema rechaza el alta y muestra un mensaje de error indicando que el RUT ya está registrado

#### Scenario: Datos inválidos

- **WHEN** un usuario envía el formulario sin nombre o con un RUT con formato inválido
- **THEN** el sistema rechaza el alta y muestra el error de validación correspondiente

### Requirement: Editar y activar/desactivar un cliente

El sistema SHALL permitir editar los datos de un cliente existente y cambiar su estado entre activo e inactivo, sin borrarlo físicamente.

#### Scenario: Edición exitosa

- **WHEN** un usuario guarda cambios válidos sobre un cliente existente
- **THEN** el sistema actualiza el registro y muestra un mensaje de éxito

#### Scenario: Desactivar un cliente

- **WHEN** un usuario marca un cliente como inactivo
- **THEN** el cliente deja de aparecer como seleccionable para nuevas ventas pero conserva su historial

### Requirement: Listar y buscar clientes

El sistema SHALL mostrar la lista de clientes y permitir buscarlos por nombre o RUT ignorando tildes y mayúsculas/minúsculas.

#### Scenario: Búsqueda ignorando tildes y mayúsculas

- **WHEN** un usuario busca "jose" y existe un cliente "José Pérez"
- **THEN** el sistema incluye a "José Pérez" en los resultados
