# Prueba técnica Alicorp

**Tiempo estimado:** 2 horas de trabajo. Tienes hasta 24 horas de calendario para entregar.

Queremos ver cómo trabajas en un proyecto frontend: cómo entiendes el código, organizas nuevas funcionalidades, construyes componentes y tomas decisiones técnicas.

No buscamos que escribas mucho código ni que construyas la interfaz más elaborada. Nos interesa que entregues una solución funcional, ordenada y fácil de mantener.

Puedes utilizar herramientas de IA durante el desarrollo. Lo importante es que puedas explicar lo que entregas, incluyendo el código generado con estas herramientas.

## Contexto

El proyecto debe estar construido con:

- **React:** para construir la interfaz.
- **TypeScript:** para mantener contratos y tipos claros.
- **Vite:** como herramienta de desarrollo.
- **shadcn/ui:** como base de los componentes visuales.
- **Vitest y React Testing Library:** para las pruebas.

El proyecto debe seguir una arquitectura basada en **Vertical Slicing**, donde el código se organiza alrededor de funcionalidades y no únicamente por tipos de archivos.

También queremos mantener una separación importante: **la lógica de presentación y aplicación debe ser independiente de React y de las librerías utilizadas para construir la interfaz**.

Esto no significa que no puedas utilizar hooks, estados o librerías de React. Significa que debes identificar qué responsabilidades pertenecen al framework y cuáles deberían funcionar sin depender de él.

No necesitas implementar reglas de negocio complejas ni desarrollar un backend. El ejercicio está enfocado en ingeniería frontend.

Recuerda: Eres responsable de crear el proyecto frontend desde 0.