import React from 'react'
import ReactDOM from 'react-dom/client'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import App from './App'
import theme from './theme'
import { initAssetCatalog } from './services/assetCatalog'

// 在 React 掛載前先從 index.json 動態載入素材庫
// 失敗時會自動 fallback 至靜態預設值，不影響 app 啟動
initAssetCatalog().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </React.StrictMode>
  )
})
