const { app, BrowserWindow } = require("electron");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  // DEV: carga Angular por HTTP
  if (!app.isPackaged) {
    win.loadURL("http://localhost:4200");
    win.webContents.openDevTools();
  } else {
    // PROD: carga Angular desde archivos (file://)
    win.loadFile(path.join(__dirname, "..", "dist", "my-app", "browser", "index.html"));
  }
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
