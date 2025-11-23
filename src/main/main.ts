import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { promises as fs } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Keep a global reference of the window object
let mainWindow: BrowserWindow | null = null;

// Determine if we're in development or production
const isDevelopment = process.env.NODE_ENV === 'development' || !app.isPackaged;

function createWindow() {
  // Resolve preload script path
  // In both dev and production, preload is built to dist-electron/preload/preload.cjs
  const preloadPath = path.join(__dirname, 'preload/preload.cjs');

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Load the app
  if (isDevelopment) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// IPC Handlers for file system operations
ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
  try {
    const data = await fs.readFile(filePath, 'utf-8');
    return data;
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('fs:writeFile', async (_event, filePath: string, data: string) => {
  try {
    // Ensure directory exists
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filePath, data, 'utf-8');
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('fs:writeFileBinary', async (_event, filePath: string, base64Data: string) => {
  try {
    // Ensure directory exists
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
    
    // Convert base64 to buffer and write
    const buffer = Buffer.from(base64Data, 'base64');
    await fs.writeFile(filePath, buffer);
    return { success: true };
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('fs:mkdir', async (_event, dirPath: string) => {
  try {
    await fs.mkdir(dirPath, { recursive: true });
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('fs:copyFile', async (_event, sourcePath: string, destPath: string) => {
  try {
    // Ensure destination directory exists
    const dir = path.dirname(destPath);
    await fs.mkdir(dir, { recursive: true });
    // Copy file
    await fs.copyFile(sourcePath, destPath);
    return { success: true };
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('fs:deleteFile', async (_event, filePath: string) => {
  try {
    await fs.unlink(filePath);
    return { success: true };
  } catch (error) {
    // Ignore if file doesn't exist
    if ((error as any).code !== 'ENOENT') {
      throw error;
    }
    return { success: true };
  }
});

ipcMain.handle('fs:readFileBinary', async (_event, filePath: string) => {
  try {
    const data = await fs.readFile(filePath);
    // Return as base64 for transfer
    return data.toString('base64');
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('fs:getFileInfo', async (_event, filePath: string) => {
  try {
    const stats = await fs.stat(filePath);
    return {
      size: stats.size,
      created: stats.birthtime,
      modified: stats.mtime
    };
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('fs:getDataDir', async () => {
  const dataDir = path.join(app.getPath('userData'), 'data', 'cases');
  await fs.mkdir(dataDir, { recursive: true }).catch(() => {
    // Ignore errors if directory already exists
  });
  return dataDir;
});

ipcMain.handle('app:getUserDataPath', async () => {
  return app.getPath('userData');
});

ipcMain.handle('dialog:showOpenDialog', async (_event, options: any) => {
  const result = await dialog.showOpenDialog(mainWindow!, options);
  return result;
});

ipcMain.handle('fs:copyMultipleFiles', async (_event, files: Array<{ sourcePath: string; destPath: string }>) => {
  try {
    const results: Array<{ success: boolean; destPath: string; error?: string }> = [];
    for (const file of files) {
      try {
        // Ensure destination directory exists
        const dir = path.dirname(file.destPath);
        await fs.mkdir(dir, { recursive: true });
        // Copy file
        await fs.copyFile(file.sourcePath, file.destPath);
        results.push({ success: true, destPath: file.destPath });
      } catch (error: any) {
        results.push({ success: false, destPath: file.destPath, error: error.message });
      }
    }
    return { success: true, results };
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('fs:deleteDirectory', async (_event, dirPath: string) => {
  try {
    await fs.rm(dirPath, { recursive: true, force: true });
    return { success: true };
  } catch (error) {
    // Ignore if directory doesn't exist
    if ((error as any).code !== 'ENOENT') {
      throw error;
    }
    return { success: true };
  }
});

ipcMain.handle('db:load', async () => {
  try {
    const dataDir = path.join(app.getPath('userData'), 'data');
    const dbPath = path.join(dataDir, 'sunflower-suite.db');
    try {
      const data = await fs.readFile(dbPath);
      return Uint8Array.from(data);
    } catch (err: any) {
      // If file not found return null so preload creates new db
      if (err.code === 'ENOENT') return null;
      throw err;
    }
  } catch (error) {
    console.error('db:load error', error);
    return null;
  }
});

ipcMain.handle('db:save', async (_e, dbArray: Uint8Array) => {
  try {
    const dataDir = path.join(app.getPath('userData'), 'data');
    const dbPath = path.join(dataDir, 'sunflower-suite.db');
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(dbPath, Buffer.from(dbArray));
    return { success: true };
  } catch (error) {
    console.error('db:save error', error);
    return { success: false, error: (error as any).message };
  }
});

// Ensure data directory exists
const dataDir = path.join(app.getPath('userData'), 'data', 'cases');
fs.mkdir(dataDir, { recursive: true }).catch(() => {
  // Ignore errors if directory already exists
});

// This method will be called when Electron has finished initialization
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Save database before app closes
app.on('before-quit', async (event) => {
  console.log('🔄 App closing, saving database...');
  try {
    // Request save from renderer process via IPC
    if (mainWindow && !mainWindow.isDestroyed()) {
      await mainWindow.webContents.executeJavaScript(`
        (async () => {
          try {
            if (window.electronAPI && window.electronAPI.db) {
              await window.electronAPI.db.save();
              console.log('💾 Database saved on app close.');
            }
          } catch (error) {
            console.error('Error saving database on close:', error);
          }
        })();
      `);
    }
  } catch (error) {
    console.error('Error in before-quit handler:', error);
  }
});

// Optional: Auto-save every 30 seconds for safety
setInterval(() => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.executeJavaScript(`
        (async () => {
          try {
            if (window.electronAPI && window.electronAPI.db) {
              await window.electronAPI.db.save();
              console.log('🔄 Auto-saving database...');
            }
          } catch (error) {
            console.error('Error in auto-save:', error);
          }
        })();
      `).catch(() => {
        // Ignore errors in auto-save
      });
    }
  } catch (error) {
    // Ignore errors in auto-save
  }
}, 30000); // 30 seconds

console.log('✅ Database persistence system activated!');

