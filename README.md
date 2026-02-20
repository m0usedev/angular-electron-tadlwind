# indice
- [angular-electron-tadlwind](#angular-electron-tadlwind)
  - [Scripts](#Scripts)

# angular-electron-tadlwind
base project for electron + angular + taldwind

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
