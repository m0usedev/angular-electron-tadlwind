# indice
- [angular-electron-tadlwind](#angular-electron-tadlwind)
  - [Scripts](#Scripts)
  - [Compilación del proyecto](#compilación-del-proyecto)

    - [`main.js` en DEV vs PROD](#mainjs-en-dev-vs-prod)

      - [Nombre del proyecto Angular](#nombre-del-proyecto-angular)
    - [Por qué `file://` cambia cosas](#por-qué-file-cambia-cosas)

      - [Assets y rutas relativas](#assets-y-rutas-relativas)
      - [Angular Router en Electron](#angular-router-en-electron)
  - [Electron Forge](#electron-forge)

    - [Integración de Forge](#integración-de-forge)
  - [Flujo de compilación](#flujo-de-compilación)

    - [Flujo DEV](#flujo-dev)
    - [Flujo PROD](#flujo-prod)
  - [Scripts](#scripts)

    - [Angular build](#angular-build)
    - [Comandos Forge](#comandos-forge)
    - [Pipeline recomendado](#pipeline-recomendado)
  - [Salida de `make` y artefactos](#salida-de-make-y-artefactos)

    - [Paquete sin instalador](#paquete-sin-instalador)
    - [Instaladores y artefactos finales](#instaladores-y-artefactos-finales)
  - [Linux y `.deb`](#linux-y-deb)

    - [Metadata requerida](#metadata-requerida)


# angular-electron-tadlwind
my-app project for electron + angular + taldwind

## Scripts

Se utiliza **npx** para ejecutar binarios instalados **localmente** en el proyecto (dentro de `node_modules/.bin`) sin depender de instalaciones globales.

> Dependencias recomendadas (dev):
> `npm i -D concurrently wait-on`

- **dev** <a id="script_dev"></a>
  - **Ejecución**: `npm run dev`
  - **Value**: `concurrently -k "npm run ng:dev" "npm run await:port && npm run elec:dev"`
  - **Descripción**: Ejecuta dos procesos en paralelo con **concurrently**.
    - Con `-k`, si uno de los procesos falla o se cierra, se cierran los demás.
    - **Proceso 1**: `npm run ng:dev` (ver [ng:dev](#script_ng_dev)) → levanta Angular.
    - **Proceso 2**: `npm run await:port && npm run elec:dev`
      - `await:port` (ver [await:port](#script_await_port)) espera a que `http://localhost:4200` esté disponible.
      - cuando está listo, ejecuta `elec:dev` (ver [elec:dev](#script_elec_dev)) para arrancar Electron apuntando al proyecto.

- **ng:dev** <a id="script_ng_dev"></a>
  - **Ejecución**: `npm run ng:dev`
  - **Value**: `npx ng serve`
  - **Descripción**: Arranca el servidor de **Angular** en modo desarrollo (por defecto en `http://localhost:4200`).

- **elec:dev** <a id="script_elec_dev"></a>
  - **Ejecución**: `npm run elec:dev`
  - **Value**: `npx electron .`
  - **Descripción**: Arranca **Electron** apuntando al proyecto actual (`.`). El entrypoint está definido en `package.json` con:
    - `"main": "electron/main.js"`

- **await:port** <a id="script_await_port"></a>
  - **Ejecución**: `npm run await:port`
  - **Value**: `npx wait-on http://localhost:4200`
  - **Descripción**: Espera a que `http://localhost:4200` esté disponible antes de continuar.

## Compilación del proyecto (Angular + Electron)

Este proyecto tiene dos modos de trabajo:

1. Desarrollo (DEV)

* Angular corre con `ng serve` en `http://localhost:4200`
* Electron abre una ventana apuntando a esa URL (HTTP)
* Ventaja: recarga rápida, HMR y debugging cómodo.

2. Producción (PROD / empaquetado)

* Angular se compila a archivos estáticos en `dist/<app>/browser`
* Electron no usa servidor: carga el `index.html` desde disco con `win.loadFile(...)` (file://)
* Ventaja: aplicación distribuible sin depender de un servidor local.

---

### 1) Punto clave: `main.js` (DEV vs PROD)

Electron decide qué cargar según `app.isPackaged`:

* DEV → `win.loadURL("http://localhost:4200")`
* PROD → `win.loadFile(.../dist/<app>/browser/index.html)`

Ejemplo de la idea (lo importante es el comportamiento):

* En desarrollo apuntas al localhost.
* En producción apuntas al `index.html` compilado.

#### Importante: nombre del proyecto Angular

El segmento `"mi-app"` en esta ruta:

`dist/mi-app/browser/index.html`

debe coincidir con el nombre del proyecto en `angular.json`:

`projects: { "mi-app": { ... } }`

Esto es crítico porque Angular genera la carpeta del build con ese nombre. Si no coincide, Electron intenta abrir un fichero que no existe y acabas con pantalla en blanco o error de carga.

---

### 2) Por qué en producción se usa `file://` y por qué importa tanto

En producción Electron abre Angular desde archivos locales. Eso cambia dos cosas:

1. Rutas de assets (JS/CSS/imagenes)
   Si Angular compila con rutas absolutas tipo `/assets/...`, al cargar con `file://` pueden fallar.

2. Angular Router
   Si usas rutas “bonitas” (sin hash), al recargar en una ruta interna puedes romper, porque no hay servidor que resuelva rutas. En Electron lo más estable suele ser usar hash routing (`#/ruta`).

#### Configuración recomendada para Electron

* Compilar Angular con rutas relativas:

  * `baseHref: "./"`
  * `deployUrl: "./"`

Esto se configura en `angular.json` dentro de `build -> configurations -> production`.

Con esto te aseguras de que todos los recursos se resuelven bien desde `file://`.

---

## Electron Forge (empaquetado)

### 3) Integración de Electron Forge

Se instala e integra así:

* `npm i -D @electron-forge/cli`
* `npx electron-forge import`

Este comando adapta el proyecto para Forge:

* Añade configuración de Forge en `package.json` (sección `config.forge`)
* Crea scripts estándar (`start`, `package`, `make`)
* La carpeta `out/` se genera cuando ejecutas `package` o `make`

Nota importante: para producción hay que compilar Angular antes (`ng build`), porque Electron en PROD carga desde `dist/...`.

---

## Flujo de compilación (cómo funciona de principio a fin)

### 4) Flujo DEV (para desarrollar)

El flujo típico es:

1. Arrancas Angular (`ng serve`)
2. Esperas a que `http://localhost:4200` esté listo (con `wait-on`)
3. Arrancas Electron

Esto evita que Electron arranque antes de que Angular esté disponible y asegura un inicio limpio.

---

### 5) Flujo PROD (para distribuir)

En producción hay dos pasos obligatorios:

1. Construir Angular
   Genera `dist/<app>/browser/index.html` y el resto de bundles.

2. Empaquetar con Forge
   Forge empaqueta Electron y mete dentro los archivos de `dist/**`.
   En el arranque empaquetado, `app.isPackaged = true`, y por eso Electron hace `loadFile(...)` al `index.html` compilado.

Si no compilas Angular antes:

* No existe `dist/...`
* Electron no puede cargar el `index.html`
* Resultado: pantalla en blanco o error.

---

## Scripts (Forge + Angular)

### 6) Scripts principales

Angular build:

* `ng:build`: `ng build --configuration production`

Comandos Forge:

* `elec-forg:start`: `electron-forge start`
* `elec-forg:package`: `electron-forge package`
* `elec-forg:make`: `electron-forge make`

Pipeline recomendado (compilar Angular siempre antes):

* `package`: `npm run ng:build && npm run elec-forg:package`
* `make`: `npm run ng:build && npm run elec-forg:make`

---

## Resultado de `make` y dónde están los artefactos

Al ejecutar `npm run make` se crean dos ubicaciones importantes dentro de `npm/out/`:

1. `npm/out/<app>-linux-x64/` (paquete “sin instalador”)
   Es la app ya montada para tu plataforma: ejecutable + carpeta `resources/` y demás.

Para probarlo en Linux:

* Entras en esa carpeta
* Ejecutas el binario: `./<nombre-del-binario>`
  (el nombre depende del `productName`)

2. `npm/out/make/` (instaladores / artefactos finales)
   Aquí Forge deja los ficheros finales según los “makers” configurados:

* Linux: `.deb` (y opcionalmente `.rpm` / `.AppImage` si los añades)
* Windows: `.exe` (Squirrel) u otros
* macOS: `.zip` / `.dmg` según maker

Si buscas “el instalador”, casi siempre está en `out/make/`.

---

## Linux: maker `.deb` y nota sobre metadata

En Linux, si usas maker-deb, es normal que necesite metadata mínima para generar bien el paquete, como:

* `description` (descripción de la app)

Si falta, el `.deb` puede fallar al generarse. La solución es declarar esa metadata en la configuración del maker-deb en `package.json` dentro de `config.forge.makers`.

---

Si quieres, en el siguiente paso te redacto exactamente la sección “configuración Forge” con el maker-deb ya puesto (con `description`) y adaptado a tu `productName`, pero con esto ya tienes la explicación completa del “por qué”, el “cómo” y el flujo.
