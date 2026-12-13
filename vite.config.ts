/** Vite 配置辅助函数：保留 TypeScript 类型提示，并让开发、构建和静态预览共用本配置。 */
import { defineConfig } from 'vite';

/**
 * 当前会话监听端口。
 * 优先读取沙箱注入的 DEPLOY_RUN_PORT；本地独立运行时回退 5000，避免在脚本中重复硬编码端口逻辑。
 */
const port = Number.parseInt(process.env.DEPLOY_RUN_PORT || '5000', 10);

export default defineConfig({
  /** 生产构建目标：JavaScript 转译到 ES2019，CSS 使用兼容旧引擎的目标语法。 */
  build: {
    target: 'es2019',
    cssTarget: 'es2015',
  },
  /** 开发服务设置：仅用于本地预览和热更新，不属于业务服务端。 */
  server: {
    /** 使用环境变量计算出的端口，并监听所有网卡以支持沙箱公网预览。 */
    port,
    host: '0.0.0.0',
    /** 允许沙箱动态域名访问开发服务器。 */
    allowedHosts: true,
    /** 热更新通道：固定客户端路径和端口，通过 HTTPS 公网域名连接并显示编译错误浮层。 */
    hmr: {
      overlay: true,
      path: '/hot/vite-hmr',
      port: 6000,
      clientPort: 443,
      timeout: 30000,
    },
    /** 云文件系统轮询监听，确保外部工作区写入也能稳定触发热更新。 */
    watch: {
      usePolling: true,
      interval: 100,
    }
  },
});
