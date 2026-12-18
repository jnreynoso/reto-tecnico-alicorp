# Movimientos del día

Pantalla React + TypeScript con Vite y componentes shadcn/ui generados mediante el CLI oficial (Radix, preset Nova). La ruta `/` presenta la lista y el formulario de movimientos para la cuenta `104020010` del `2026-11-16`, como pide el reto. Las herramientas de pruebas manuales solicitadas después se habilitan con `/?manual=1`.

## Arranque

1. En `account-management-backend`, ejecutar `pnpm install`, `pnpm build` y `pnpm start`.
2. En este proyecto, ejecutar `pnpm install` y `pnpm dev`. Abrir la URL local que muestra Vite.
3. Abrir el día directamente en la API o desde **Gestión del día** en `/?manual=1`:

```sh
curl -i -H 'Content-Type: application/json' -d '{"accountNumber":"104020010","date":"2026-11-16","openingBalanceInCents":100000,"currency":"PEN"}' http://localhost:3000/v1/account-days
```

El proxy de Vite dirige `/v1` a `http://localhost:3000`. Actualizar la lista después de abrir el día. Los datos se mantienen en memoria mientras el backend esté en ejecución.

En el modo manual, **Movimientos** permite listar y agregar abonos y cargos. En **Gestión del día** se puede configurar cuenta/fecha, abrir, leer la respuesta JSON y cerrar con el saldo reportado. **Errores API** muestra las últimas 20 respuestas de error, incluido el origen de diagnósticos locales de respuesta inválida. No se permite navegar entre las pestañas ni cambiar el día mientras se envía una operación. La moneda de la captura de movimientos proviene de la última lectura confirmada; el formulario se deshabilita hasta tener un día válido. Los códigos de moneda son tres letras mayúsculas, con dos decimales por convención de centavos del reto y sin conversiones.

`pnpm build` comprueba TypeScript estricto (incluidas las pruebas) y genera la distribución. `pnpm test` ejecuta pruebas de conversión, coordinación sin React y componentes con Vitest y React Testing Library. `pnpm lint` verifica el código. La configuración oficial de shadcn/ui se conserva en `components.json`.
